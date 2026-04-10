from __future__ import annotations

import json
import logging
from config import call_reasoning_model
from models.schemas import DecompositionResult, WorldConfig

logger = logging.getLogger(__name__)

DECOMPOSE_PROMPT = """You are an expert Southeast Asian cross-border e-commerce analyst.

The user has a business decision question. Your job is to:
1. Extract the key business variables from their question.
2. Generate exactly 3 parallel world configurations representing different strategic paths.

For a market expansion question, the 3 worlds should represent meaningfully different strategies (e.g., Market A first, Market B first, Dual expansion).

Respond ONLY with valid JSON matching this exact schema:
{{
  "original_query": "<the user's original question>",
  "market": "<target market(s)>",
  "budget": "<budget mentioned or 'unspecified'>",
  "timeline": "<timeline mentioned or '12 months default'>",
  "product_type": "<product/business type>",
  "risk_tolerance": "<inferred risk tolerance: low/medium/high>",
  "worlds": [
    {{
      "world_id": "world_a",
      "world_name": "<descriptive name e.g. 'Indonesia First'>",
      "description": "<2-3 sentence description of this strategic path>",
      "key_variables": {{
        "primary_market": "<market>",
        "investment_split": "<how budget is allocated>",
        "timeline": "<expected timeline>",
        "key_risk": "<biggest risk for this path>"
      }},
      "growth_scenario": "<optimistic|baseline|pessimistic>"
    }},
    ... (3 worlds total)
  ]
}}

User's question: {query}"""


async def decompose_scenario(query: str, *, return_route: bool = False):
    """Stage 1: Decompose a business question into 3 parallel world configurations."""
    logger.info("Stage 1: Decomposing scenario...")

    outcome = await call_reasoning_model(
        messages=[
            {"role": "system", "content": "You are a precise JSON generator. Output only valid JSON, no markdown fences."},
            {"role": "user", "content": DECOMPOSE_PROMPT.format(query=query)},
        ],
        temperature=0.7,
    )

    content = outcome.response.choices[0].message.content.strip()
    # Strip markdown fences if present
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()

    data = json.loads(content)
    result = DecompositionResult(
        original_query=data.get("original_query", query),
        market=data.get("market", "SEA"),
        budget=data.get("budget", "unspecified"),
        timeline=data.get("timeline", "12 months"),
        product_type=data.get("product_type", "general"),
        risk_tolerance=data.get("risk_tolerance", "medium"),
        worlds=[WorldConfig(**w) for w in data["worlds"]],
    )

    logger.info(f"Decomposed into {len(result.worlds)} worlds.")
    if return_route:
        return result, outcome.model
    return result
