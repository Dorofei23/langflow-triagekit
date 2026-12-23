import inspect
import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from components.stage import Stage
from studio import STAGES, process
from server import app


class StudioTests(unittest.TestCase):
    def test_generic_appearance_requires_detail(self):
        for report in ("The screen looks strange.", "My app looks really odd",
                       "Этот экран выглядит очень странно"):
            state = {"report": report}
            process("triage", state)
            self.assertEqual(state["reason"], "Missing action and observable failure")
        state = {"report": "The wrong screen opens on cold launch"}
        process("triage", state)
        self.assertNotEqual(state["reason"], "Missing action and observable failure")

    def test_installed_graph(self):
        graph = json.loads(Path("Studio.json").read_text())["data"]
        self.assertEqual(len(graph["edges"]), len(STAGES) + 1)
        current = next(n for n in graph["nodes"] if n["id"].startswith("ChatInput-"))
        for op in STAGES:
            target = next(
                e["target"] for e in graph["edges"] if e["source"] == current["id"]
            )
            current = next(n for n in graph["nodes"] if n["id"] == target)
            template = current["data"]["node"]["template"]
            self.assertEqual(template["operation"]["value"], op)
            self.assertIn(inspect.getsource(Stage).strip(), template["code"]["value"])

    @patch.dict(os.environ, {"OPENAI_API_KEY": "fake"})
    @patch("openai.OpenAI")
    def test_vision_and_arbitrary_input(self, client):
        result = {
            "title": "Avatar crash",
            "steps": "Select a large image",
            "check": "Profile stays open",
        }
        create = client.return_value.chat.completions.create
        create.return_value.choices[0].message.content = json.dumps(result)
        create.return_value.usage.prompt_tokens = 81
        create.return_value.usage.completion_tokens = 17
        with TestClient(app) as api:
            payload = {
                "report": "App crashes while uploading an avatar",
                "image": "data:image/jpeg;base64,QUJD",
            }
            self.assertEqual(api.post("/api/triage", json=payload).status_code, 422)
            create.assert_not_called()
            res = api.post("/api/triage", json={**payload, "ai": True})
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertEqual([row["id"] for row in data["trace"]], STAGES)
            self.assertEqual(data["book"]["id"], "CUSTOM")
            self.assertEqual(data["book"]["steps"], result["steps"])
            self.assertIsNone(data["test"])
            self.assertEqual(data["usage"], [{"input": 81, "output": 17}])
            self.assertNotIn("base64", res.text)
            self.assertEqual(
                create.call_args.kwargs["messages"][1]["content"][1]["image_url"][
                    "url"
                ],
                payload["image"],
            )
