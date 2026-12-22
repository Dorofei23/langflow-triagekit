import json
import os
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from server import app
import integrations as m

ENV = dict(
    TRIAGE_GITHUB_TOKEN="gh-example",
    TRIAGE_GITHUB_REPO="orbit/mobile",
    LINEAR_TEAM="Mobile",
    LINEAR_API_KEY="linear-example",
    TRIAGE_SENTRY_PROJECT="orbit/android",
    SENTRY_MCP_ACCESS_TOKEN="sentry-example",
)


class Integrations(unittest.TestCase):
    def test_validation(self):
        client = TestClient(app)
        for q in ("repo:other/name", "token=anything", "a OR b", "   ", "a" * 121):
            self.assertEqual(
                client.post(
                    "/api/investigate", json=dict(query=q, providers=["GitHub"])
                ).status_code,
                422,
            )
        for extras in [
            dict(team="other"),
            dict(providers=["Other"]),
            dict(providers=[]),
            dict(report="private"),
        ]:
            self.assertEqual(
                client.post(
                    "/api/investigate",
                    json={**dict(query="Save", providers=["GitHub"]), **extras},
                ).status_code,
                422,
            )

    def test_outputs(self):
        self.assertEqual(
            m.normalize(
                "Sentry",
                "a/b",
                "Error",
                dict(
                    title="oops",
                    shortId="APP-1",
                    url="https://sentry.io.example.com/issues",
                ),
            )["url"],
            "",
        )
        with self.assertRaises(ValueError):
            m.normalize(
                "GitHub",
                "a/b",
                "Issue",
                dict(title="bad", number=1, html_url="https://github.com/a/c/issues/1"),
            )

    @patch.dict(os.environ, ENV)
    def test_scoped_protocol(self):
        calls = []

        def transport(request):
            host = request.url.host
            provider = next(
                p
                for p, (base, _, _) in m.SERVICES.items()
                if httpx.URL(base).host == host
            )
            self.assertEqual(
                request.headers["authorization"],
                "Bearer " + ENV[m.SERVICES[provider][1]],
            )
            if provider == "GitHub":
                self.assertEqual(request.headers["X-MCP-Readonly"], "true")
            if provider == "Sentry":
                self.assertEqual(request.url.path, "/mcp/orbit/android")
            if provider == "Linear":
                self.assertEqual(request.url.path, "/mcp/readonly")
            if request.method != "POST":
                return httpx.Response(405)
            packet = json.loads(request.content)
            method = packet["method"]
            if method.startswith("notifications/"):
                return httpx.Response(202)
            if method == "initialize":
                result = dict(
                    protocolVersion=packet["params"]["protocolVersion"],
                    capabilities={"tools": {}},
                    serverInfo=dict(name="fixture", version="1"),
                )
            elif method == "tools/list":
                fields = {
                    "GitHub": ["query", "perPage"],
                    "Linear": ["team", "query", "limit"],
                    "Sentry": ["organizationSlug", "projectSlugOrId", "query", "limit"],
                }[provider]
                names = {
                    "GitHub": ["search_issues", "search_pull_requests"],
                    "Linear": ["list_issues"],
                    "Sentry": ["search_issues"],
                }[provider]
                result = dict(
                    tools=[
                        dict(
                            name=name,
                            inputSchema=dict(
                                type="object", properties={k: {} for k in fields}
                            ),
                        )
                        for name in ["delete_issue", *names]
                    ]
                )
            else:
                self.assertEqual(method, "tools/call")
                name = packet["params"]["name"]
                args = packet["params"]["arguments"]
                calls.append((provider, name, args))
                if provider == "GitHub":
                    data = {
                        "items": [
                            dict(
                                title="Save twice",
                                number=4 if name == "search_issues" else 23,
                                body="token=secret user@example.com",
                            )
                        ]
                    }
                elif provider == "Linear":
                    data = {
                        "issues": [
                            dict(
                                identifier="MOB-42",
                                title="Save twice",
                                url="https://linear.app/team/issue/MOB-42?private=1",
                            )
                        ]
                    }
                else:
                    data = {
                        "issues": [
                            dict(
                                shortId="ANDROID-17",
                                title="DuplicateRecordError",
                                occurrences=36,
                            )
                        ]
                    }
                result = {"content": [dict(type="text", text=json.dumps(data))]}
                if provider == "Sentry":
                    result["structuredContent"] = data
            return httpx.Response(
                200, json={"jsonrpc": "2.0", "id": packet["id"], "result": result}
            )

        client = TestClient(app)
        original = httpx.AsyncClient
        with patch(
            "integrations.httpx.AsyncClient",
            side_effect=lambda **kw: original(
                transport=httpx.MockTransport(transport), **kw
            ),
        ):
            response = client.post(
                "/api/investigate",
                json=dict(query="Save twice", providers=list(m.SERVICES)),
            )
        groups = response.json()["groups"]
        self.assertEqual([len(g["items"]) for g in groups], [2, 1, 1], groups)
        self.assertEqual(len(calls), 4)
        self.assertIn(
            (
                "GitHub",
                "search_pull_requests",
                dict(query="repo:orbit/mobile is:pr Save twice", perPage=4),
            ),
            calls,
        )
        self.assertIn(
            ("Linear", "list_issues", dict(query="Save twice", team="Mobile", limit=5)),
            calls,
        )
        self.assertIn(
            (
                "Sentry",
                "search_issues",
                dict(
                    query="Save twice",
                    organizationSlug="orbit",
                    projectSlugOrId="android",
                    limit=5,
                ),
            ),
            calls,
        )
        for value in ("secret", "user@example.com", "private=1", "gh-example"):
            self.assertNotIn(value, response.text)

    @patch.dict(os.environ, ENV)
    def test_isolation(self):
        async def fetch(p, *args):
            if p == "GitHub":
                raise Exception("secret")
            if p == "Linear":
                raise TimeoutError()
            return []

        with patch("integrations.fetch", side_effect=fetch):
            result = TestClient(app).post(
                "/api/investigate", json=dict(query="Save", providers=list(m.SERVICES))
            )
        self.assertEqual(
            [g["status"] for g in result.json()["groups"]],
            ["unavailable", "timeout", "empty"],
        )
        self.assertNotIn("secret", result.text)
