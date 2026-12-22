import json
import re

from lfx.custom import Component
from lfx.io import MessageTextInput, Output
from lfx.schema.message import Message


class Playbooks(Component):
    display_name = "Find playbooks"
    name = "Playbooks"
    icon = "BookOpen"
    description = "Match two independent signals per mobile regression."
    inputs = [MessageTextInput(name="report", display_name="Synthetic report")]
    outputs = [Output(name="context", display_name="Candidates", method="search")]

    def search(self) -> Message:
        books = [
            ("NAV-01", "Lost scroll position",
             r"back|return|reopen", r"top|scroll|position",
             "Scroll to row 40, open it, then navigate back.",
             "The same row remains visible. Repeat with a cold deep link and expect row 1."),
            ("SYNC-02", "Stale data on resume",
             r"resume|foreground|return|reopen", r"stale|old|refresh|outdated",
             "Background the app, change the fixture on a second client, then resume.",
             "The new value appears without a manual refresh. Repeat offline and check the stale indicator."),
            ("SAVE-03", "Duplicate submission",
             r"twice|double|duplicate|two", r"save|submit|created|submission",
             "Delay the response by 2 seconds and tap Save twice on a new draft.",
             "Exactly one record exists. Simulate a timeout and retry the same draft."),
        ]
        text = self.report.strip()
        matches = []
        for code, title, trigger, symptom, steps, check in books:
            hits = [re.search(r"\b(?:" + pattern + r")\b", text, re.I)
                    for pattern in (trigger, symptom)]
            if all(hits):
                matches.append(dict(id=code, title=title, evidence=[h[0] for h in hits],
                                    steps=steps, check=check))
        return Message(text=json.dumps(dict(report=text, books=matches)))
