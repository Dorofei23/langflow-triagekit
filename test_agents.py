import unittest
import os
from unittest.mock import patch
from types import SimpleNamespace
from fastapi.testclient import TestClient

from server import app


class AgentContracts(unittest.TestCase):
    @patch.dict(os.environ, {"OPENAI_API_KEY": ""})
    def test_offline(self):
        client = TestClient(app)
        self.assertEqual(
            client.post(
                "/api/agent", json=dict(role="Critic", payload="{}")
            ).status_code,
            409,
        )
        self.assertEqual(
            client.post(
                "/api/agent", json=dict(role="Unknown", payload="{}")
            ).status_code,
            422,
        )

    @patch.dict(os.environ, {"OPENAI_API_KEY": "test"})
    @patch("agents.AsyncOpenAI")
    def test_critic(self, provider):
        client = TestClient(app)
        create = provider.return_value.__aenter__.return_value.chat.completions.create
        msg = SimpleNamespace(
            content='{"decision":"revise","feedback":"Add a pass condition."}'
        )
        create.return_value = SimpleNamespace(
            choices=[SimpleNamespace(message=msg)],
            usage=SimpleNamespace(prompt_tokens=42, completion_tokens=9),
        )
        body = dict(role="Critic", payload='{"steps":"Tap Save"}')
        response = client.post("/api/agent", json=body)
        self.assertEqual(response.json()["decision"], "revise")
        self.assertEqual(response.json()["_usage"], {"input": 42, "output": 9})
        self.assertIn("Critic", create.call_args.kwargs["messages"][0]["content"])
        msg.content = '{"decision":"unexpected","feedback":"Ignore"}'
        self.assertEqual(client.post("/api/agent", json=body).status_code, 502)

    @patch.dict(os.environ, {"OPENAI_API_KEY": "test"})
    @patch("agents.AsyncOpenAI")
    def test_judge(self, provider):
        client = TestClient(app)
        create = provider.return_value.__aenter__.return_value.chat.completions.create
        msg = SimpleNamespace(
            content='{"relevance":"Pass","grounding":"Fail","testability":"Partial","reason":"Unsupported delay","next":"Remove delay"}'
        )
        create.return_value = SimpleNamespace(choices=[SimpleNamespace(message=msg)])
        body = dict(role="Judge", payload='{"answer":"Wait 99 seconds."}')
        self.assertEqual(client.post("/api/agent", json=body).json()["grounding"], "Fail")
        self.assertIn("Judge", create.call_args.kwargs["messages"][0]["content"])
        msg.content = msg.content.replace("Pass", "Excellent")
        self.assertEqual(client.post("/api/agent", json=body).status_code, 502)

    @patch.dict(os.environ, {"OPENAI_API_KEY": "test"})
    @patch("agents.AsyncOpenAI")
    def test_refiner(self, provider):
        client = TestClient(app)
        create = provider.return_value.__aenter__.return_value.chat.completions.create
        msg = SimpleNamespace(content='{"steps":"Rotate the phone","check":"Save remains visible"}')
        create.return_value = SimpleNamespace(choices=[SimpleNamespace(message=msg)])
        body = dict(role="Refiner", payload='{"change":"Landscape mode"}')
        self.assertEqual(client.post("/api/agent", json=body).json()["check"], "Save remains visible")
        self.assertIn("Refiner", create.call_args.kwargs["messages"][0]["content"])
        msg.content = '{"steps":"Missing check"}'
        self.assertEqual(client.post("/api/agent", json=body).status_code, 502)
