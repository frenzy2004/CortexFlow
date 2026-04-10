"""
Orchestrator — runs Bull and Bear agents in parallel, then Synthesizer.
Streams all events via Server-Sent Events.
"""
import asyncio
import json
from typing import AsyncGenerator

from fastapi import APIRouter
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from agents.bull import BullAgent
from agents.bear import BearAgent
from agents.synthesizer import run_synthesizer

router = APIRouter()


class ForecastRequest(BaseModel):
    question: str


async def _run_agent_to_queue(
    agent,
    question: str,
    queue: asyncio.Queue,
    transcript_store: dict,
    agent_name: str,
):
    """Run an agent and push all its events to the shared queue."""
    transcript_parts = []
    try:
        async for event in agent.run(question):
            await queue.put({"event": agent_name, "data": json.dumps(event)})
            # Collect text for synthesizer transcript
            if event.get("type") in ("thinking", "conclusion", "tool_result"):
                transcript_parts.append(event.get("content", ""))
        transcript_store[agent_name] = "\n".join(transcript_parts)
    except Exception as e:
        await queue.put({
            "event": "error",
            "data": json.dumps({
                "agent": agent_name,
                "message": str(e),
                "recoverable": True,
            }),
        })
        transcript_store[agent_name] = f"Error during research: {str(e)}"
    finally:
        await queue.put({"event": "agent_complete", "data": json.dumps({"agent": agent_name})})


async def _stream_forecast(question: str) -> AsyncGenerator[dict, None]:
    """
    Core orchestration logic:
    1. Bull and Bear run in parallel
    2. Synthesizer runs after both complete
    3. Yields SSE events throughout
    """
    queue: asyncio.Queue = asyncio.Queue()
    transcript_store: dict[str, str] = {}

    bull = BullAgent()
    bear = BearAgent()

    # Launch parallel agents
    bull_task = asyncio.create_task(
        _run_agent_to_queue(bull, question, queue, transcript_store, "bull_agent")
    )
    bear_task = asyncio.create_task(
        _run_agent_to_queue(bear, question, queue, transcript_store, "bear_agent")
    )

    completed_agents = 0
    required_agents = 2

    # Drain the queue until both agents complete
    while completed_agents < required_agents:
        try:
            msg = await asyncio.wait_for(queue.get(), timeout=120.0)
        except asyncio.TimeoutError:
            yield {"event": "error", "data": json.dumps({"message": "Agent timeout"})}
            bull_task.cancel()
            bear_task.cancel()
            return

        if msg["event"] == "agent_complete":
            completed_agents += 1

        yield msg

    # Ensure tasks are cleaned up
    await asyncio.gather(bull_task, bear_task, return_exceptions=True)

    # Run synthesizer
    bull_transcript = transcript_store.get("bull_agent", "No bull research available.")
    bear_transcript = transcript_store.get("bear_agent", "No bear research available.")

    try:
        async for event in run_synthesizer(question, bull_transcript, bear_transcript):
            yield {"event": "synthesizer", "data": json.dumps(event)}
    except Exception as e:
        yield {
            "event": "error",
            "data": json.dumps({"agent": "synthesizer", "message": str(e)}),
        }

    yield {"event": "done", "data": "{}"}


@router.post("/api/forecast")
async def forecast(request: ForecastRequest):
    """
    SSE endpoint. Streams agent progress events in real time.

    Event types:
      bull_agent   — step events from the Bull agent
      bear_agent   — step events from the Bear agent
      synthesizer  — step events from the Synthesizer
      agent_complete — one agent finished
      error        — agent-level error (partial results may still be available)
      done         — all done
    """
    async def event_generator():
        async for event in _stream_forecast(request.question):
            yield event

    return EventSourceResponse(event_generator())
