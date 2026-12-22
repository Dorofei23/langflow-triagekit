import json
import time

from lfx.custom import Component
from lfx.io import MessageTextInput, Output, StrInput
from lfx.schema.message import Message


class Stage(Component):
    name = "Stage"
    display_name = "TriageKit stage"
    icon = "Workflow"
    inputs = [
        MessageTextInput(name="payload", display_name="Case"),
        StrInput(name="operation", display_name="Operation"),
    ]
    outputs = [Output(name="result", display_name="Case", method="execute")]

    def execute(self) -> Message:
        from studio import process

        state = json.loads(self.payload)
        start = time.perf_counter()
        detail = process(self.operation, state)
        state.setdefault("trace", []).append(
            dict(
                id=self.operation,
                detail=detail,
                ms=round((time.perf_counter() - start) * 1000, 2),
            )
        )
        return Message(text=json.dumps(state, ensure_ascii=False))
