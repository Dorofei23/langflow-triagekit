"""Re-run the installed LFX workflow with MiniLM on the portable graph fixtures."""

import asyncio
import json
from pathlib import Path

import studio
from vectors import Index


async def compare():
    studio.index = Index()
    rows = []
    for row in json.loads(Path("evaluation/results.json").read_text())["rows"]:
        result = await studio.run_case({"report": row["report"]})
        actual = (result["book"] or {}).get("id", "ASK")
        rows.append(
            {
                "report": row["report"],
                "actual": actual,
                "answer": result["draft"],
                "references": [i["id"] for i in result["semantic"]],
            }
        )
    Path("evaluation/semantic.json").write_text(
        json.dumps(rows, indent=2, ensure_ascii=False) + "\n"
    )


if __name__ == "__main__":
    asyncio.run(compare())
