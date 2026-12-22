import json

from lfx.custom import Component
from lfx.io import MessageTextInput, Output
from lfx.schema.message import Message


class Review(Component):
    name = "Review"
    display_name = "Check evidence"
    icon = "ShieldCheck"
    description = "Allow retrieved IDs only. Return a draft or request clarification."
    inputs = [MessageTextInput(name="plan", display_name="Proposed plan")]
    outputs = [Output(name="draft", display_name="QA draft", method="render")]

    def render(self) -> Message:
        data = json.loads(self.plan)
        book = next((b for b in data["books"] if b["id"] == data["choice"]), None)
        if not book or data.get("reason"):
            reason = data.get("reason") or (
                "Multiple candidates"
                if data["mode"] == "Offline"
                else "No supported model selection"
            )
            return Message(
                text=f"**Needs clarification · {data['mode']}** — {reason}\n\n"
                "Which single action triggered the problem? What did you expect "
                "and what happened instead? Include OS and build."
            )
        lines = [
            f"**{book['id']} · {book['title']}** — {data['mode']}",
            "Matched terms: " + " + ".join(book["evidence"]),
            "**Try** " + book["steps"],
            "**Regression check** " + book["check"],
        ]
        for issue in data.get("similar", []):
            lines.append(
                f"**Possible match · {issue['id']}** {issue['title']} "
                f"(BM25 {issue['score']:.2f}, shared: {', '.join(issue['terms'])})"
            )
        probe = data.get("probe")
        if isinstance(probe, str) and 0 < len(probe.strip()) <= 320:
            import html

            lines.append(
                "**Unverified model suggestion** <code>"
                + html.escape(" ".join(probe.split()))
                + "</code>"
            )
        lines.append(
            "_Draft only. Confirm OS, build and actual behavior before filing._"
        )
        return Message(text="\n\n".join(lines))
