from __future__ import annotations

import asyncio
import json
import logging
from config import WORLD_REASONING_MODEL, call_reasoning_model
from models.schemas import WorldConfig, WorldAnalysis, Perspective

logger = logging.getLogger(__name__)

WORLD_ANALYSIS_PROMPT = """You are analyzing a business expansion scenario for a Southeast Asian e-commerce seller.

SCENARIO CONTEXT:
- Original question: {query}
- This world: {world_name}
- Description: {description}
- Key variables: {key_variables}

Analyze this scenario from FOUR distinct stakeholder perspectives. For each, provide a concise but substantive analysis (3-4 sentences).

Respond ONLY with valid JSON matching this exact schema:
{{
  "world_id": "{world_id}",
  "world_name": "{world_name}",
  "summary": "<2-3 sentence executive summary of this path>",
  "market_perspective": {{
    "role": "Market Expert",
    "title": "<specific insight title>",
    "content": "<3-4 sentences on market opportunity, competition, demand signals>"
  }},
  "risk_perspective": {{
    "role": "Regulatory Advisor",
    "title": "<specific insight title>",
    "content": "<3-4 sentences on regulatory barriers, compliance costs, legal risks>"
  }},
  "finance_perspective": {{
    "role": "Financial Analyst",
    "title": "<specific insight title>",
    "content": "<3-4 sentences on ROI projections, cash flow impact, break-even timeline>"
  }},
  "customer_perspective": {{
    "role": "Target Customer",
    "title": "<specific insight title>",
    "content": "<3-4 sentences from the perspective of the target buyer in this market>"
  }},
  "debate_takeaway": "<1-2 sentences capturing the central trade-off in this world>",
  "action_steps": [
    "<concrete action step 1>",
    "<concrete action step 2>",
    "<concrete action step 3>"
  ]
}}"""


DEFAULT_ACTION_STEPS = [
    "Validate pricing and unit economics with a 30-day launch plan.",
    "Confirm compliance, logistics, and localization requirements before spend ramps up.",
    "Prepare a focused marketing test with clear weekly revenue checkpoints.",
]


def _parse_perspective(data: dict) -> Perspective:
    return Perspective(
        role=data.get("role", "Analyst"),
        title=data.get("title", "Analysis"),
        content=data.get("content", ""),
    )


def _normalize_action_steps(raw_steps: list[str] | None) -> list[str]:
    steps = [step.strip() for step in (raw_steps or []) if isinstance(step, str) and step.strip()]
    for fallback_step in DEFAULT_ACTION_STEPS:
        if len(steps) >= 3:
            break
        steps.append(fallback_step)
    return steps[:4]


async def _analyze_single_world(
    query: str,
    world: WorldConfig,
    *,
    return_route: bool = False,
):
    """Run a single world analysis via GMI Cloud."""
    prompt = WORLD_ANALYSIS_PROMPT.format(
        query=query,
        world_id=world.world_id,
        world_name=world.world_name,
        description=world.description,
        key_variables=json.dumps(world.key_variables),
    )

    outcome = await call_reasoning_model(
        messages=[
            {"role": "system", "content": "You are a precise JSON generator. Output only valid JSON, no markdown fences."},
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.7,
        primary_model=WORLD_REASONING_MODEL,
    )

    content = outcome.response.choices[0].message.content.strip()
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()

    data = json.loads(content)

    result = WorldAnalysis(
        world_id=data.get("world_id", world.world_id),
        world_name=data.get("world_name", world.world_name),
        summary=data.get("summary", world.description),
        market_perspective=_parse_perspective(data.get("market_perspective", {})),
        risk_perspective=_parse_perspective(data.get("risk_perspective", {})),
        finance_perspective=_parse_perspective(data.get("finance_perspective", {})),
        customer_perspective=_parse_perspective(data.get("customer_perspective", {})),
        action_steps=_normalize_action_steps(data.get("action_steps")),
        debate_takeaway=data.get("debate_takeaway", data.get("summary", world.description)),
    )
    if return_route:
        return result, outcome.model
    return result


async def analyze_worlds(query: str, worlds: list[WorldConfig]) -> list[WorldAnalysis]:
    """Stage 2: Run 3 parallel world analyses via GMI Cloud."""
    logger.info(f"Stage 2: Analyzing {len(worlds)} worlds in parallel...")
    results = await analyze_worlds_progressive(query, worlds)
    logger.info("All world analyses complete.")
    return list(results)


async def analyze_worlds_progressive(
    query: str,
    worlds: list[WorldConfig],
    on_result=None,
) -> list[WorldAnalysis]:
    """Run world analyses in parallel and optionally report each result as it finishes."""

    async def _run(index: int, world: WorldConfig):
        return index, await _analyze_single_world(query, world)

    tasks = [asyncio.create_task(_run(i, world)) for i, world in enumerate(worlds)]
    results: list[WorldAnalysis | None] = [None] * len(worlds)

    for task in asyncio.as_completed(tasks):
        index, result = await task
        results[index] = result
        if on_result is not None:
            maybe_coro = on_result(index, result)
            if asyncio.iscoroutine(maybe_coro):
                await maybe_coro

    return [result for result in results if result is not None]
