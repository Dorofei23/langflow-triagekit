import json
import os
import secrets
import time
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import urlsplit

os.environ.setdefault("LANGFLOW_CONFIG_DIR", str(Path(".cache/lfx").resolve()))

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

import linear_client
from components.history import History
from components.plan import Planner
from components.retrieve import Playbooks
from components.review import Review
from detox import generate
from vectors import Index


@asynccontextmanager
async def lifespan(app):
    app.state.index = Index() if Path(".cache/model.onnx").is_file() else None
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None)
pending = {}


@app.middleware("http")
async def local_only(request: Request, next_handler):
    origin = request.headers.get("origin")
    if request.url.hostname not in {"localhost", "127.0.0.1", "testserver"} or (
        origin and urlsplit(origin).netloc != request.headers["host"]
    ):
        return JSONResponse({"detail": "Local requests only"}, 403)
    if request.method == "POST" and not request.headers.get(
        "content-type", ""
    ).startswith("application/json"):
        return JSONResponse({"detail": "JSON required"}, 415)
    response = await next_handler(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"
    )
    return response


class Text(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    report: str = Field(min_length=1, max_length=2000)
    ai: bool = False


class Issue(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    description: str = Field(min_length=1, max_length=6000)


class Confirmation(BaseModel):
    token: str


def team():
    return os.getenv("LINEAR_TEAM", "") if os.getenv("LINEAR_API_KEY") else ""


@app.get("/api/status")
def status():
    return dict(
        semantic=app.state.index is not None,
        ai=bool(os.getenv("OPENAI_API_KEY")),
        team=team(),
    )


@app.post("/api/triage")
def triage(body: Text):
    key = os.getenv("OPENAI_API_KEY", "") if body.ai else ""
    if body.ai and not key:
        raise HTTPException(409, "OpenAI key is not configured.")
    context = Playbooks(report=body.report).search().text
    data = json.loads(History(context=context).rank().text)
    if app.state.index:
        app.state.index.enrich(data)
    plan = Planner(context=json.dumps(data), key_value=key).choose().text
    data = json.loads(plan)
    draft = Review(plan=plan).render().text
    book = next(
        (b for b in data["books"] if data["choice"] == b["id"] and not data["reason"]),
        None,
    )
    test = generate(book, body.report, key) if book else None
    return dict(
        book=book,
        draft=draft,
        mode=data["mode"],
        test=test,
        similar=data["similar"],
        semantic=data.get("semantic", []),
        probe=data.get("probe")
        if book and isinstance(data.get("probe"), str) and len(data["probe"]) <= 320
        else None,
    )


async def invoke(action, fields):
    if not team():
        raise HTTPException(409, "Set LINEAR_TEAM and LINEAR_API_KEY first.")
    try:
        return {"result": await linear_client.call(action, fields)}
    except Exception:
        raise HTTPException(
            502,
            "Linear MCP failed. Check permissions and verify Linear before retrying.",
        ) from None


@app.post("/api/linear/search")
async def search(body: Text):
    return await invoke("search", dict(query=body.report, limit=5))


@app.post("/api/linear/preview")
async def preview(issue: Issue):
    if not team():
        raise HTTPException(409, "Linear is not configured.")
    now = time.monotonic()
    for k in list(pending):
        if pending[k][0] < now:
            pending.pop(k)
    if len(pending) >= 100:
        raise HTTPException(429, "Too many pending previews.")
    token = secrets.token_urlsafe()
    pending[token] = (now + 300, issue, team())
    return dict(token=token, team=team(), **issue.model_dump())


@app.post("/api/linear/confirm")
async def confirm(body: Confirmation):
    entry = pending.pop(body.token, None)
    if not entry or entry[0] < time.monotonic() or entry[2] != team():
        raise HTTPException(409, "Preview expired or already submitted.")
    return await invoke("create", entry[1].model_dump())


if Path("dist").is_dir():
    app.mount("/", StaticFiles(directory="dist", html=True), name="ui")
