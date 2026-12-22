"""Run the exported graph with no credentials or external API calls."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from components.history import History
from components.plan import Planner
from components.retrieve import Playbooks
from components.review import Review

CASES = [
    ("On iOS, going back resets scroll to top.", "NAV-01"),
    ("Android shows stale data on resume.", "SYNC-02"),
    ("Tapping Save twice created two records.", "SAVE-03"),
    ("The app is broken.", "Needs clarification"),
    ("On return the scroll jumps and data is stale.", "Needs clarification"),
]


class FlowTests(unittest.TestCase):
    def test_export(self):
        flow = json.loads(Path("TriageKit.json").read_text())["data"]
        self.assertEqual(len(flow["edges"]), 5)
        for cls in [Playbooks, History, Planner, Review]:
            import inspect

            node = next(n for n in flow["nodes"] if n["id"].startswith(cls.name + "-"))
            template = node["data"]["node"]["template"]
            self.assertIn(inspect.getsource(cls).strip(), template["code"]["value"])
            if cls is Planner:
                self.assertFalse(template["key_value"].get("value"))

    def test_offline(self):
        with tempfile.TemporaryDirectory() as folder:
            for report, expected in CASES:
                with self.subTest(report=report):
                    result = subprocess.check_output(
                        ["lfx", "run", "TriageKit.json", report],
                        text=True,
                        env=dict(os.environ, LANGFLOW_CONFIG_DIR=folder),
                        timeout=90,
                    )
                    answer = json.loads(result)["result"]
                    self.assertIn(expected, answer)
                    self.assertIn("Offline", answer)

    def test_reference_rank(self):
        for report, expected in [(CASES[0][0], "MOB-118"), ("iOS", None)]:
            context = Playbooks(report=report).search().text
            refs = json.loads(History(context=context).rank().text)["similar"]
            self.assertEqual(refs[0]["id"] if refs else None, expected)

    @patch("openai.OpenAI")
    def test_skip_model(self, api):
        for report in [
            "Fixed: keyboard covers Save.",
            "unknown",
            "Offline worked. I lost my password.",
        ]:
            context = Playbooks(report=report).search().text
            plan = Planner(context=context, key_value="fake").choose().text
            self.assertEqual(json.loads(plan)["choice"], "ASK")
        api.assert_not_called()

    @patch("openai.OpenAI")
    def test_model_boundary(self, api):
        create = api.return_value.chat.completions.create
        context = Playbooks(report=CASES[4][0]).search().text
        for choice, expected in [
            ("SYNC-02", "Airplane mode"),
            ("SAVE-03", "Needs clarification"),
        ]:
            answer = json.dumps(dict(choice=choice, probe="Airplane mode"))
            create.return_value = SimpleNamespace(
                choices=[SimpleNamespace(message=SimpleNamespace(content=answer))]
            )
            plan = Planner(context=context, key_value="fake").choose().text
            self.assertIn(expected, Review(plan=plan).render().text)
        create.side_effect = TimeoutError()
        plan = Planner(context=context, key_value="fake").choose().text
        self.assertIn("Model unavailable", Review(plan=plan).render().text)


if __name__ == "__main__":
    unittest.main()
