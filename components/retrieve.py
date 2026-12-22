import json
import re

from lfx.custom import Component
from lfx.io import MessageTextInput, Output
from lfx.schema.message import Message


class Playbooks(Component):
    display_name = "Find playbooks"
    name = "Playbooks"
    icon = "BookOpen"
    description = "Collect trigger and symptom spans for each mobile regression."
    inputs = [MessageTextInput(name="report", display_name="Synthetic report")]
    outputs = [Output(name="context", display_name="Candidates", method="search")]

    @staticmethod
    def catalog():
        # A pair of evidence groups is required. Keep the original matched spans.
        return [
            (
                "NAV-01",
                "Lost scroll position",
                "back|return|returning|reopen|pop|swipe back",
                "top|scroll|position|first row|first item|place|start of the list",
                "Scroll to row 40, open it, then navigate back.",
                "The same row remains visible. Repeat with a cold deep link and expect row 1.",
            ),
            (
                "SYNC-02",
                "Stale data on resume",
                "resume|foreground|return|returning|reopen|switch back|resuming",
                "stale|old|refresh|outdated|previous value|yesterday|out of date",
                "Background the app, change the fixture on a second client, then resume.",
                "The new value appears without a manual refresh. Repeat offline and check the stale indicator.",
            ),
            (
                "SAVE-03",
                "Duplicate submission",
                "twice|double|duplicate|duplicates|two|multiple",
                "save|submit|created|submission|records|drafts|saving",
                "Delay the response by 2 seconds and tap Save twice on a new draft.",
                "Exactly one record exists. Simulate a timeout and retry the same draft.",
            ),
            (
                "LINK-04",
                "Deep link loses its destination",
                "deep link|universal link|invite link|app link",
                "home|wrong screen|landing page|dashboard|ignored|wrong tab",
                "Terminate the app and open an item link with a signed-in test account.",
                "The linked item opens. Repeat signed out and verify the destination survives sign-in.",
            ),
            (
                "INPUT-05",
                "Keyboard covers a control",
                "keyboard|keypad",
                "covers|hides|hidden|behind|obscures|overlaps|blocked",
                "On a small screen, focus the final field and switch to a numeric keyboard.",
                "The primary action stays reachable. Rotate the device and repeat with large text.",
            ),
            (
                "QUEUE-06",
                "Offline edits disappear",
                "offline|airplane mode|reconnect|reconnecting|without signal",
                "lost|missing|disappear|disappeared|gone|vanish|vanished|discarded",
                "Go offline, edit a saved draft, restart the app and reconnect.",
                "The pending edit survives restart and syncs once. Repeat with an interrupted upload.",
            ),
        ]

    def search(self) -> Message:
        books = self.catalog()
        text = self.report.strip()
        matches = []
        for code, title, trigger, symptom, steps, check in books:
            for sentence in re.split(r"[.!?]+", text):
                hits = [
                    re.search(r"\b(?:" + pattern + r")\b", sentence, re.I)
                    for pattern in (trigger, symptom)
                ]
                if all(hits):
                    matches.append(
                        dict(
                            id=code,
                            title=title,
                            evidence=[h[0] for h in hits],
                            steps=steps,
                            check=check,
                        )
                    )
                    break
        # Deliberately narrow English heuristics, not a general negation detector.
        reason = ""
        if re.search(
            r"\b(больше не|исправлено|не перекрывает|no longer|fixed|resolved|never|doesn['’]t|does not|works fine|no duplicates?|nothing|i want to|how can i)\b",
            text,
            re.I,
        ):
            reason = "Possible negation, request or resolved report"
        elif not matches:
            reason = "No matching trigger and symptom"
        return Message(text=json.dumps(dict(report=text, books=matches, reason=reason)))
