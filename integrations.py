"""Scoped, read-only evidence retrieval across the three hosted MCP services."""

import asyncio
import json
import os
import re
from typing import Annotated, Literal
from urllib.parse import urlsplit

import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client
from pydantic import BaseModel, ConfigDict, Field, field_validator

Provider = Literal["GitHub", "Linear", "Sentry"]
Providers = Annotated[list[Provider], Field(min_length=1, max_length=3)]
Query = Annotated[str, Field(min_length=2, max_length=120)]
SERVICES = {
    "GitHub": (
        "https://api.githubcopilot.com/mcp/",
        "TRIAGE_GITHUB_TOKEN",
        "TRIAGE_GITHUB_REPO",
    ),
    "Linear": ("https://mcp.linear.app/mcp/readonly", "LINEAR_API_KEY", "LINEAR_TEAM"),
    "Sentry": (
        "https://mcp.sentry.dev/mcp/",
        "SENTRY_MCP_ACCESS_TOKEN",
        "TRIAGE_SENTRY_PROJECT",
    ),
}


class Search(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    query: Query
    providers: Providers

    @field_validator("query")
    @classmethod
    def keywords(cls, value):
        if (
            not re.fullmatch(r"[\w .#-]+", value)
            or not re.search(r"\w", value)
            or re.search(r"\b(?:OR|AND|NOT)\b", value)
        ):
            raise ValueError("Use plain keywords without search operators")
        return value


def scopes():
    ready = {}
    for name, (_, secret, key) in SERVICES.items():
        scope = os.getenv(key, "").strip()
        if not os.getenv(secret, "").strip() or not scope:
            continue
        if name == "Linear":
            if len(scope) > 100:
                continue
        elif not re.fullmatch(r"[\w-][\w.-]{0,99}/[\w-][\w.-]{0,99}", scope, re.ASCII):
            continue
        ready[name] = scope
    return ready


def clean(value, size=180):
    text = " ".join(str(value or "").split())
    text = re.sub(
        r"(?i)(?:bearer\s+|(?:password|access_token|api_key|token)\s*[:=]\s*|gh[pousr]_|github_pat_|lin_api_|sntrys_)[^\s]+|[\w.+-]+@[\w.-]+",
        "[redacted]",
        text,
    )
    return text[:size]


def records(result):
    if result.isError:
        raise ValueError("Tool rejected search")

    def unpack(value):
        if isinstance(value, list):
            return value
        if isinstance(value, dict):
            if "title" in value and any(
                k in value for k in ("number", "identifier", "shortId")
            ):
                return [value]
            for key in (
                "issues",
                "items",
                "results",
                "nodes",
                "data",
                "result",
                "content",
            ):
                if key in value:
                    return unpack(value[key])
            if value.get("total_count") == 0 or value.get("totalCount") == 0:
                return []
        if isinstance(value, str):
            try:
                return unpack(json.loads(value))
            except json.JSONDecodeError:
                if re.search(
                    r"(?i)^\s*(no (?:matching )?(?:issues|results|pull requests)|0 results)",
                    value,
                ):
                    return []
                matches = re.findall(
                    r"\[([A-Z][\w-]*-\w+)\]\((https://[^)]+)\)[^\n]*\n+([^\n]+)", value
                )
                if matches:
                    return [
                        dict(shortId=k, url=u, title=t.strip("* "))
                        for k, u, t in matches
                    ]
        raise ValueError("Unknown result format")

    if result.structuredContent:
        try:
            return unpack(result.structuredContent)
        except ValueError:
            pass
    texts = [part.text for part in result.content if part.type == "text"]
    if not texts:
        raise ValueError("Missing results")
    return [row for text in texts for row in unpack(text)]


def normalize(provider, scope, kind, row):
    if not isinstance(row, dict) or not row.get("title"):
        raise ValueError("Missing title")
    title = clean(row["title"])
    if provider == "GitHub":
        number = int(row["number"])
        key = f"#{number}"
        path = "pull" if kind == "PR" else "issues"
        url = f"https://github.com/{scope}/{path}/{number}"
        original = row.get("html_url") or row.get("htmlUrl")
        if original and original.lower() != url.lower():
            raise ValueError("Outside scope")
        details = [row.get("state"), row.get("body")]
    else:
        key = clean(row.get("identifier" if provider == "Linear" else "shortId"), 48)
        if not key:
            raise ValueError("Missing issue key")
        url = row.get("url") or row.get("permalink") or ""
        parsed = urlsplit(url)
        host = parsed.hostname or ""
        valid = (
            host == "linear.app"
            if provider == "Linear"
            else host == "sentry.io" or host.endswith(".sentry.io")
        )
        if not valid or parsed.scheme != "https" or parsed.username or "\\" in url:
            url = ""
        else:
            url = parsed._replace(query="", fragment="").geturl()
        if provider == "Linear":
            details = [row.get("status"), row.get("description")]
        else:
            details = [
                row.get("status"),
                row.get("culprit"),
                str(row["occurrences"]) + " events" if "occurrences" in row else "",
                row.get("lastSeen"),
            ]
    return dict(
        provider=provider,
        kind=kind,
        key=key,
        title=title,
        detail=clean(" · ".join(clean(x) for x in details if x), 210),
        url=url,
    )


async def fetch(provider, scope, query):
    url, secret, _ = SERVICES[provider]
    headers = {"Authorization": "Bearer " + os.environ[secret]}
    if provider == "GitHub":
        headers["X-MCP-Readonly"] = "true"
        calls = [
            (kind, (tool,), dict(query=f"repo:{scope} is:{tag} {query}", perPage=4))
            for kind, tool, tag in [
                ("Issue", "search_issues", "issue"),
                ("PR", "search_pull_requests", "pr"),
            ]
        ]
    elif provider == "Linear":
        calls = [
            (
                "Ticket",
                ("list_issues", "search_issues"),
                dict(team=scope, query=query, limit=5),
            )
        ]
    else:
        org, project = scope.split("/")
        url += scope
        calls = [("Error", ("search_issues",), dict(query=query, limit=5))]
    items = []
    async with (
        asyncio.timeout(35),
        httpx.AsyncClient(
            headers=headers, timeout=25, follow_redirects=False
        ) as client,
        streamable_http_client(url, http_client=client) as (read, write, _),
        ClientSession(read, write) as session,
    ):
        await session.initialize()
        cursor = None
        catalog = {}
        for _ in range(6):
            page = await session.list_tools(cursor=cursor)
            catalog.update({tool.name: tool.inputSchema for tool in page.tools})
            cursor = page.nextCursor
            if not cursor:
                break
        for kind, names, args in calls:
            name = next(n for n in names if n in catalog)
            schema = catalog[name]
            props = schema.get("properties", {})
            if provider == "Sentry":
                for k, v in {
                    "organizationSlug": org,
                    "projectSlugOrId": project,
                    "projectSlug": project,
                }.items():
                    if k in props:
                        args[k] = v
                if "query" not in props and "naturalLanguageQuery" in props:
                    args["naturalLanguageQuery"] = args.pop("query")
            for optional in ["limit", "perPage"]:
                if optional not in props:
                    args.pop(optional, None)
            if (
                not args.keys() <= props.keys()
                or not set(schema.get("required", [])) <= args.keys()
            ):
                raise ValueError("Incompatible MCP schema")
            rows = records(await session.call_tool(name, args))
            items.extend(normalize(provider, scope, kind, r) for r in rows[:5])
    return items


async def investigate(request: Search):
    ready = scopes()

    async def one(provider):
        if provider not in ready:
            return dict(provider=provider, status="unconfigured", items=[])
        try:
            rows = await fetch(provider, ready[provider], request.query)
            return dict(provider=provider, status="ok" if rows else "empty", items=rows)
        except TimeoutError:
            state = "timeout"
        except Exception:
            state = "unavailable"
        return dict(provider=provider, status=state, items=[])

    return {
        "groups": await asyncio.gather(
            *(one(p) for p in dict.fromkeys(request.providers))
        )
    }
