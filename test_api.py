import json
import os
import subprocess
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from server import app
from detox import FLOWS, generate


class Dashboard(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app).__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client.__exit__(None, None, None)

    def test_lab_isolation(self):
        lab = self.client.get("/lab.html?route=SAVE-03&build=buggy")
        self.assertEqual(lab.status_code, 200)
        policy = lab.headers["content-security-policy"]
        self.assertIn("frame-ancestors 'self'", policy)
        self.assertIn("sandbox allow-scripts", policy)
        self.assertIn("default-src 'none'", policy)
        self.assertNotIn("allow-same-origin", policy)
        main = self.client.get("/").headers["content-security-policy"]
        self.assertIn("frame-ancestors 'none'", main)

    def test_reports(self):
        for report, route in [
            ("Клавиатура перекрывает кнопку сохранения", "INPUT-05"),
            ("Cold launch from a URL sends me to the main screen.", "LINK-04"),
            ("Дважды нажал сохранить и создалось две записи", "SAVE-03"),
            ("After tapping Save twice, I get two records.", "SAVE-03"),
            ("No longer seeing two records on save", None),
            ("The app is broken.", None),
        ]:
            with self.subTest(report=report):
                output = self.client.post("/api/triage", json={"report": report}).json()
                self.assertEqual(
                    (output["book"] or {}).get("id"), route, output["semantic"]
                )
                self.assertEqual(bool(output["test"]), bool(route))

    def test_validation(self):
        post = self.client.post
        self.assertEqual(post("/api/triage", json={"report": "  "}).status_code, 422)
        self.assertEqual(
            post(
                "/api/triage",
                json={"report": "ok"},
                headers={"Origin": "https://elsewhere.test"},
            ).status_code,
            403,
        )

    @patch.dict(os.environ, {"LINEAR_API_KEY": "mock", "LINEAR_TEAM": "Example"})
    @patch("linear_client.call")
    def test_single_use(self, call):
        call.return_value = "ok"
        post = self.client.post
        payload = {"title": "Test", "description": "Synthetic"}
        token = post("/api/linear/preview", json=payload).json()["token"]
        call.assert_not_called()
        self.assertEqual(
            post("/api/linear/confirm", json={"token": token}).status_code, 200
        )
        self.assertEqual(
            post("/api/linear/confirm", json={"token": token}).status_code, 409
        )
        call.assert_awaited_once_with("create", payload)

    def test_detox(self):
        for code in FLOWS:
            test = generate({"id": code, "title": "Sample"}, "report")
            subprocess.run(
                ["node", "--check"], input=test["code"], text=True, check=True
            )

    @patch("openai.OpenAI")
    def test_model(self, api):
        api.return_value.chat.completions.create.return_value.choices[
            0
        ].message.content = json.dumps(
            {"title": "Repro", "repeat": True, "setup": ["rotate"]}
        )
        test = generate({"id": "NAV-01", "title": "Sample"}, "report", "fake")
        self.assertEqual(test["source"], "Model")
        self.assertIn("i <= 2", test["code"])
        self.assertIn("landscape", test["code"])


class MCPTransport(unittest.IsolatedAsyncioTestCase):
    @patch.dict(os.environ, {"LINEAR_API_KEY": "fake", "LINEAR_TEAM": "QA"})
    async def test_protocol(self):
        import httpx
        import linear_client

        calls = []

        def handler(request):
            self.assertEqual(request.headers["Authorization"], "Bearer fake")
            self.assertEqual(request.url.host, "mcp.linear.app")
            if request.method != "POST":
                return httpx.Response(405)
            packet = json.loads(request.content)
            method = packet["method"]
            if method.startswith("notifications/"):
                return httpx.Response(202)
            if method == "initialize":
                result = {
                    "protocolVersion": packet["params"]["protocolVersion"],
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "fixture", "version": "1"},
                }
            elif method == "tools/list":
                result = {
                    "tools": [
                        {
                            "name": name,
                            "inputSchema": {
                                "type": "object",
                                "properties": {key: {} for key in fields},
                            },
                        }
                        for name, fields in [
                            ("list_issues", ["query", "limit", "team"]),
                            ("save_issue", ["title", "description", "team"]),
                        ]
                    ]
                }
            else:
                self.assertEqual(method, "tools/call")
                calls.append(packet["params"])
                result = {"content": [{"type": "text", "text": "QA-7"}]}
            return httpx.Response(
                200, json={"jsonrpc": "2.0", "id": packet["id"], "result": result}
            )

        client = httpx.AsyncClient
        with patch(
            "linear_client.httpx.AsyncClient",
            side_effect=lambda **kw: client(
                transport=httpx.MockTransport(handler), **kw
            ),
        ):
            for action, fields, tool in [
                ("search", {"query": "scroll", "limit": 5}, "list_issues"),
                (
                    "create",
                    {"title": "Example", "description": "Synthetic"},
                    "save_issue",
                ),
            ]:
                self.assertEqual(await linear_client.call(action, fields), "QA-7")
                self.assertEqual(calls[-1]["name"], tool)
                self.assertEqual(calls[-1]["arguments"], dict(team="QA", **fields))
