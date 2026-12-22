"""Frozen, labeled QA retrieval and routing evaluation. No provider calls."""

import asyncio
import json
import sys
from pathlib import Path

import studio
from vectors import Index

root = Path("evaluation")
fixture = json.loads((root / "holdout.json").read_text())
docs = [
    dict(name="Policy", loc=key, text=value)
    for key, value in fixture["documents"].items()
]


async def run():
    old = {r["report"] for r in json.loads((root / "results.json").read_text())["rows"]}
    assert len(set(row[3] for row in fixture["cases"]) - old) == len(fixture["cases"])
    rows = []
    try:
        for mode in ["lexical", "hybrid"]:
            studio.index = Index() if mode == "hybrid" else None
            for i, (lang, expected, target, report) in enumerate(fixture["cases"]):
                assert target is None or target in fixture["documents"]
                if mode == "lexical":
                    rows.append({"report": report})
                result = await studio.run_case(
                    dict(report=report, chunks=docs, ai=False)
                )
                ranked = [s["loc"] for s in result["sources"]]
                assert all(
                    s["text"] == fixture["documents"][s["loc"]]
                    and s["text"] in result["draft"]
                    for s in result["sources"]
                )
                rows[i][mode] = {
                    "route": (result["book"] or {}).get("id", "ASK"),
                    "ranked": ranked,
                }
            print(mode, "done", flush=True)
    finally:
        await studio.shutdown()
    path = root / "benchmark.json"
    if "--check" in sys.argv:
        assert rows == json.loads(path.read_text()), (
            "Benchmark drift. Review changed predictions."
        )
    else:
        path.write_text(json.dumps(rows, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    asyncio.run(run())
