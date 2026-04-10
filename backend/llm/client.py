"""
GLM 5.1 client wrapper using OpenAI-compatible API.
Handles the tool-calling agentic loop and yields structured events.
"""
import json
from typing import AsyncGenerator, Callable, Any
from openai import AsyncOpenAI

from config import GLM_API_KEY, GLM_BASE_URL, GLM_MODEL_NAME


def _make_client() -> AsyncOpenAI:
    return AsyncOpenAI(
        api_key=GLM_API_KEY,
        base_url=GLM_BASE_URL,
    )


async def run_agent_loop(
    system_prompt: str,
    user_message: str,
    tools: list[dict],
    tool_executor: Callable[[str, dict], Any],
    max_iterations: int = 10,
) -> AsyncGenerator[dict, None]:
    """
    Run a GLM 5.1 agent loop with tool-calling.

    Yields structured event dicts:
      {"type": "thinking",       "content": "..."}
      {"type": "tool_call",      "name": "...", "args": {...}}
      {"type": "tool_result",    "name": "...", "result": "..."}
      {"type": "browser_action", "url": "...", "content": "...", "screenshot": "base64..."}
      {"type": "conclusion",     "content": "..."}

    tool_executor: async callable(tool_name: str, tool_args: dict) -> str | dict
    """
    client = _make_client()
    messages: list[Any] = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_message},
    ]

    for _ in range(max_iterations):
        accumulated_content = ""
        accumulated_tool_calls: dict[int, dict] = {}

        # Stream from GLM 5.1
        async with client.chat.completions.stream(
            model=GLM_MODEL_NAME,
            messages=messages,
            tools=tools,
            tool_choice="auto",
        ) as stream:
            async for chunk in stream:
                if not chunk.choices:
                    continue
                delta = chunk.choices[0].delta

                if delta.content:
                    accumulated_content += delta.content
                    yield {"type": "thinking", "content": delta.content}

                if delta.tool_calls:
                    for tc_delta in delta.tool_calls:
                        idx = tc_delta.index
                        if idx not in accumulated_tool_calls:
                            accumulated_tool_calls[idx] = {
                                "id": "",
                                "name": "",
                                "arguments": "",
                            }
                        if tc_delta.id:
                            accumulated_tool_calls[idx]["id"] = tc_delta.id
                        if tc_delta.function:
                            if tc_delta.function.name:
                                accumulated_tool_calls[idx]["name"] = tc_delta.function.name
                            if tc_delta.function.arguments:
                                accumulated_tool_calls[idx]["arguments"] += tc_delta.function.arguments

        # No tool calls → final response
        if not accumulated_tool_calls:
            if accumulated_content:
                yield {"type": "conclusion", "content": accumulated_content}
            return

        # Build tool_calls list for assistant message
        tool_calls_list = []
        for idx in sorted(accumulated_tool_calls.keys()):
            tc = accumulated_tool_calls[idx]
            tool_calls_list.append({
                "id": tc["id"],
                "type": "function",
                "function": {
                    "name": tc["name"],
                    "arguments": tc["arguments"],
                },
            })

        messages.append({
            "role": "assistant",
            "content": accumulated_content or None,
            "tool_calls": tool_calls_list,
        })

        # Execute each tool call, yield events, collect results
        tool_results: dict[int, str] = {}
        for idx in sorted(accumulated_tool_calls.keys()):
            tc = accumulated_tool_calls[idx]
            tool_name = tc["name"]
            try:
                tool_args = json.loads(tc["arguments"]) if tc["arguments"] else {}
            except json.JSONDecodeError:
                tool_args = {}

            yield {"type": "tool_call", "name": tool_name, "args": tool_args}

            result = await tool_executor(tool_name, tool_args)

            if isinstance(result, dict) and "screenshot" in result:
                yield {
                    "type": "browser_action",
                    "url": result.get("url", ""),
                    "content": result.get("content", ""),
                    "screenshot": result.get("screenshot"),
                }
                tool_results[idx] = result.get("content", "No content extracted.")
            else:
                result_str = str(result)
                yield {"type": "tool_result", "name": tool_name, "result": result_str}
                tool_results[idx] = result_str

        # Feed tool results back into conversation
        for idx in sorted(accumulated_tool_calls.keys()):
            tc = accumulated_tool_calls[idx]
            messages.append({
                "role": "tool",
                "tool_call_id": tc["id"],
                "content": tool_results.get(idx, ""),
            })

    yield {"type": "conclusion", "content": "Research complete (max iterations reached)."}
