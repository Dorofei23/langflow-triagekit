"""Stateless MCP calls. Never let model output choose a tool or a team."""

import asyncio
import os

import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client


async def call(action, fields):
    allowed = {
        "search": ("list_issues", "search_issues"),
        "create": ("save_issue", "create_issue"),
    }[action]
    headers = {"Authorization": "Bearer " + os.environ["LINEAR_API_KEY"]}
    async with (
        asyncio.timeout(35),
        httpx.AsyncClient(headers=headers, timeout=30) as client,
    ):
        async with streamable_http_client(
            "https://mcp.linear.app/mcp", http_client=client
        ) as (reader, writer, _):
            async with ClientSession(reader, writer) as session:
                await session.initialize()
                tools = (await session.list_tools()).tools
                tool = next(t for name in allowed for t in tools if t.name == name)
                props = tool.inputSchema.get("properties", {})
                payload = {**fields, "team": os.environ["LINEAR_TEAM"]}
                if not payload.keys() <= props.keys():
                    raise ValueError("Unsupported Linear MCP schema")
                result = await session.call_tool(tool.name, payload)
                if result.isError:
                    raise ValueError("Linear rejected request")
                return "\n".join(x.text for x in result.content if x.type == "text")[
                    :12000
                ]
