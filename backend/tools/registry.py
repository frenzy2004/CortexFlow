"""
Tool registry — maps tool names to their async execution functions.
Used by the agent loop to dispatch tool calls from GLM 5.1.
"""
from tools.search import web_search
from tools.browser import browse_url, extract_content


async def execute_tool(tool_name: str, tool_args: dict) -> str | dict:
    """
    Dispatch a tool call by name.

    Returns:
        - str for search/extract results
        - dict{"url", "content", "screenshot"} for browser actions
    """
    if tool_name == "web_search":
        query = tool_args.get("query", "")
        return await web_search(query)

    elif tool_name == "browse_url":
        url = tool_args.get("url", "")
        reason = tool_args.get("reason", "")
        return await browse_url(url, reason)

    elif tool_name == "extract_content":
        what = tool_args.get("what_to_extract", "")
        return await extract_content(what)

    else:
        return f"Unknown tool: {tool_name}"
