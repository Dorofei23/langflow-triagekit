"""Replay a curated suite against the exported graph and the original router."""

import asyncio
import json
import os
import re
import tempfile
from pathlib import Path


async def evaluate():
    from lfx.run import run_flow
    from evaluation.baseline import Playbooks as Original

    rows = []
    for report, expected, *reference in json.loads(
        Path("evaluation/cases.json").read_text()
    ):
        old = json.loads(Original(report=report).search().text)["books"]
        baseline = old[0]["id"] if len(old) == 1 else "ASK"
        run = await run_flow(script_path=Path("TriageKit.json"), input_value=report)
        answer = run["result"]
        header = re.match(r"\*\*(Needs clarification|[A-Z]+-\d+) · ", answer)
        if not header or "Offline" not in answer:
            raise ValueError(answer)
        actual = "ASK" if header[1] == "Needs clarification" else header[1]
        refs = re.findall(r"Possible match · (MOB-\d+)", answer)
        rows.append(
            dict(
                report=report,
                expected=expected,
                baseline=baseline,
                actual=actual,
                reference=reference[0] if reference else None,
                retrieved=refs,
                answer=answer,
            )
        )
        print(len(rows), actual, flush=True)
    return rows


def summary(rows):
    labeled = [r for r in rows if r["reference"]]
    return {
        "cases": len(rows),
        "baseline_correct": sum(r["baseline"] == r["expected"] for r in rows),
        "correct": sum(r["actual"] == r["expected"] for r in rows),
        "false_drafts": sum(
            r["actual"] != "ASK" and r["expected"] == "ASK" for r in rows
        ),
        "missed_drafts": sum(
            r["actual"] == "ASK" and r["expected"] != "ASK" for r in rows
        ),
        "labeled": len(labeled),
        "hit_at_2": sum(r["reference"] in r["retrieved"] for r in labeled),
    }


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        os.environ["LANGFLOW_CONFIG_DIR"] = folder
        rows = asyncio.run(evaluate())
    scores = summary(rows)
    print(scores)
    output = json.dumps(dict(scores=scores, rows=rows), indent=2, ensure_ascii=False)
    Path("evaluation/results.json").write_text(output + "\n")
    template = Path("docs/template.html")
    if template.exists():
        Path("demo.html").write_text(
            template.read_text().replace("/*RESULTS*/", output.replace("<", r"\u003c"))
        )
