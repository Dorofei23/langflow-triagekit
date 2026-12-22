import json
from pathlib import Path

from lfx.components.input_output import ChatInput, ChatOutput
from lfx.graph import Graph

from components.history import History
from components.plan import Planner
from components.retrieve import Playbooks
from components.review import Review


def build():
    start = ChatInput().set(should_store_message=False)
    library = Playbooks().set(report=start.message_response)
    history = History().set(context=library.search)
    planner = Planner().set(context=history.rank)
    review = Review().set(plan=planner.choose)
    end = ChatOutput().set(input_value=review.render, should_store_message=False)
    flow = Graph(start=start, end=end).dump(
        "TriageKit", "Mobile bug reports to reviewable QA drafts"
    )
    order = ["ChatInput", "Playbooks", "History", "Planner", "Review", "ChatOutput"]
    for node in flow["data"]["nodes"]:
        node["position"] = {"x": 420 * order.index(node["id"].split("-")[0]), "y": 100}
    Path("TriageKit.json").write_text(json.dumps(flow, indent=2) + "\n")


if __name__ == "__main__":
    build()
