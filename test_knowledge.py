import unittest
import json
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from fastapi.testclient import TestClient
from server import app
from knowledge import search

REPORT = "Tapping Save twice created two records on a slow connection."
DOC = {
    "name": "policy.md",
    "loc": "§1",
    "text": "AC-17 Tapping Save twice on a slow connection must create one record.",
}


class Retrieval(unittest.TestCase):
    def test_lexical(self):
        self.assertEqual(search("different subject", [DOC]), [])
        self.assertEqual(search(REPORT, [DOC])[0]["text"], DOC["text"])

    def test_studio(self):
        with TestClient(app) as c:
            self.assertEqual(
                c.post(
                    "/api/triage", json={"report": REPORT, "chunks": [DOC] * 121}
                ).status_code,
                422,
            )
            result = c.post(
                "/api/triage", json={"report": REPORT, "chunks": [DOC]}
            ).json()
            self.assertIn("AC-17", result["draft"])
            self.assertGreater(result["sources"][0]["cosine"], 0)
            self.assertEqual(result["book"]["id"], "SAVE-03")


class MCP(unittest.IsolatedAsyncioTestCase):
    async def test_stdio(self):
        params = StdioServerParameters(
            command=sys.executable,
            args=["triage_mcp.py"],
            env={"TRIAGE_GITHUB_TOKEN": ""},
        )
        async with stdio_client(params) as streams, ClientSession(*streams) as c:
            await c.initialize()
            self.assertEqual(len((await c.list_tools()).tools), 5)
            for name, args, expected in [
                (
                    "investigate_bug",
                    dict(query="Save twice", providers=["GitHub"]),
                    "unconfigured",
                ),
                ("search_knowledge", dict(query=REPORT, chunks=[DOC]), "AC-17"),
                ("find_duplicates", dict(report=REPORT), "MOB-192"),
                ("triage_bug", dict(report=REPORT, chunks=[DOC]), "AC-17"),
                ("generate_test_cases", dict(report=REPORT), "SAVE-03"),
            ]:
                result = await c.call_tool(name, args)
                self.assertFalse(result.isError, str(result.content)[:300])
                self.assertIn(expected, json.dumps(result.structuredContent))
