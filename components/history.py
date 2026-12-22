import json
import math
import re
from collections import Counter

from lfx.custom import Component
from lfx.io import MessageTextInput, Output
from lfx.schema.message import Message


class History(Component):
    name = "History"
    display_name = "Rank similar issues"
    icon = "History"
    description = "BM25 over local synthetic tickets. Suggest at most two references."
    inputs = [MessageTextInput(name="context", display_name="Candidates")]
    outputs = [Output(name="ranked", display_name="Evidence", method="rank")]

    @staticmethod
    def catalog():
        return {
            "MOB-118": "iOS swipe back resets scroll to top on the search results screen",
            "MOB-142": "Android back from item detail loses position in the list",
            "MOB-159": "Android shows stale data on resume until manual refresh",
            "MOB-181": "After foreground the feed shows yesterday prices",
            "MOB-192": "Tapping save twice created two records on slow network",
            "MOB-208": "Double submit duplicates drafts after timeout",
            "MOB-219": "Universal link opens home instead of item after sign in",
            "MOB-233": "Deep link opens wrong tab after cold start",
            "MOB-249": "iOS keyboard covers save button in portrait",
            "MOB-265": "Numeric keypad hides submit action on small screen",
            "MOB-271": "Offline edits disappeared after restart and reconnect",
            "MOB-310": "Draft lost in airplane mode after app restart",
        }

    def rank(self) -> Message:
        issues = self.catalog()

        def tokens(value):
            stop = set(
                "the in from and on to an of after a is my at for it when".split()
            )
            return [t for t in re.findall(r"[a-z0-9]+", value.lower()) if t not in stop]

        data = json.loads(self.context)
        docs = {key: Counter(tokens(title)) for key, title in issues.items()}
        count = len(docs)
        mean = sum(d.total() for d in docs.values()) / count
        df = Counter(term for doc in docs.values() for term in doc)
        query = set(tokens(data["report"]))
        ranked = []
        for key, doc in docs.items():
            shared = sorted(query.intersection(doc))
            if len(shared) < 2:
                continue
            k = 1.2 * (0.25 + 0.75 * doc.total() / mean)
            score = sum(
                math.log(1 + (count - df[t] + 0.5) / (df[t] + 0.5))
                * doc[t]
                * 2.2
                / (doc[t] + k)
                for t in shared
            )
            ranked.append(
                dict(id=key, title=issues[key], score=round(score, 2), terms=shared)
            )
        data["similar"] = sorted(ranked, key=lambda x: -x["score"])[:2]
        return Message(text=json.dumps(data))
