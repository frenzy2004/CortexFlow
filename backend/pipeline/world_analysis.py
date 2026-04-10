from __future__ import annotations

import asyncio
import json
import logging
from config import gmi_client, GMI_MODEL, call_llm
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
  "action_steps": [
    "<concrete action step 1>",
    "<concrete action step 2>",
    "<concrete action step 3>"
  ]
}}"""


def _parse_perspective(data: dict) -> Perspective:
    return Perspective(
        role=data.get("role", "Analyst"),
        title=data.get("title", "Analysis"),
        content=data.get("content", ""),
    )


async def _analyze_single_world(query: str, world: WorldConfig) -> WorldAnalysis:
    """Run a single world analysis via GMI Cloud."""
    prompt = WORLD_ANALYSIS_PROMPT.format(
        query=query,
        world_id=world.world_id,
        world_name=world.world_name,
        description=world.description,
        key_variables=json.dumps(world.key_variables),
    )

    response = await call_llm(
        gmi_client,
        model=GMI_MODEL,
        messages=[
            {"role": "system", "content": "You are a precise JSON generator. Output only valid JSON, no markdown fences."},
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.7,
    )

    content = response.choices[0].message.content.strip()
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()

    data = json.loads(content)

    return WorldAnalysis(
        world_id=data.get("world_id", world.world_id),
        world_name=data.get("world_name", world.world_name),
        summary=data.get("summary", ""),
        market_perspective=_parse_perspective(data.get("market_perspective", {})),
        risk_perspective=_parse_perspective(data.get("risk_perspective", {})),
        finance_perspective=_parse_perspective(data.get("finance_perspective", {})),
        customer_perspective=_parse_perspective(data.get("customer_perspective", {})),
        action_steps=data.get("action_steps", []),
    )


async def analyze_worlds(query: str, worlds: list[WorldConfig]) -> list[WorldAnalysis]:
    """Stage 2: Run 3 parallel world analyses via GMI Cloud."""
    logger.info(f"Stage 2: Analyzing {len(worlds)} worlds in parallel...")
    tasks = [_analyze_single_world(query, w) for w in worlds]
    results = await asyncio.gather(*tasks)
    logger.info("All world analyses complete.")
    return list(results)
