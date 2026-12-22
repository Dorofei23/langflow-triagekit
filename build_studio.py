import json
from pathlib import Path

from lfx.components.input_output import ChatInput, ChatOutput
from lfx.graph import Graph
from components.stage import Stage
from studio import STAGES


def build():
    first = ChatInput().set(should_store_message=False)
    prev = first.message_response
    nodes = []
    for operation in STAGES:
        node = Stage().set(payload=prev, operation=operation)
        nodes.append(node)
        prev = node.execute
    last = ChatOutput().set(input_value=prev, should_store_message=False)
    flow = Graph(start=first, end=last).dump(
        "TriageKit Studio", "Installed workflow · requires the TriageKit Python modules"
    )
    for node in flow["data"]["nodes"]:
        config = node["data"]["node"]
        if "operation" in config["template"]:
            operation = config["template"]["operation"]["value"]
            config["display_name"] = operation.title()
            pos = 1 + STAGES.index(operation)
        else:
            pos = 0 if node["id"].startswith("ChatInput") else len(STAGES) + 1
        node["position"] = {"x": 420 * pos, "y": 100}
    Path("Studio.json").write_text(json.dumps(flow, indent=2) + "\n")


if __name__ == "__main__":
    build()
