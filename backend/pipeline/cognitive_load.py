from __future__ import annotations

import asyncio
import json
import logging
from config import zai_client, ZAI_MODEL, call_llm
from models.schemas import WorldAnalysis, CognitiveLoadScore, CLIDimension, CLIZone

logger = logging.getLogger(__name__)

CLI_PROMPT = """You are a decision science expert applying cognitive load theory to business decisions.

Score the following business scenario on 8 cognitive load dimensions, each from 1 (low) to 10 (high).

SCENARIO:
- Path: {world_name}
- Summary: {summary}
- Market view: {market}
- Risk view: {risk}
- Finance view: {finance}
- Customer view: {customer}

DIMENSIONS TO SCORE:
1. Decision Complexity — number of variables, options, interdependencies
2. Uncertainty Level — ambiguity, missing information, contradictory signals
3. Information Density — volume of data points requiring processing
4. Time Pressure — urgency, deadlines, cascading effects
5. Emotional Stakes — financial risk, career implications, team impact
6. Reversibility — how easily the decision can be undone (high = hard to reverse = higher load)
7. Stakeholder Complexity — number of parties affected, conflicting interests
8. Domain Novelty — unfamiliar territory = higher cognitive load

Respond ONLY with valid JSON:
{{
  "world_id": "{world_id}",
  "dimensions": [
    {{"name": "Decision Complexity", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Uncertainty Level", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Information Density", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Time Pressure", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Emotional Stakes", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Reversibility", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Stakeholder Complexity", "score": <1-10>, "reasoning": "<1 sentence>"}},
    {{"name": "Domain Novelty", "score": <1-10>, "reasoning": "<1 sentence>"}}
  ],
  "composite_score": <0-100 weighted composite>,
  "zone": "<green|yellow|red>",
  "recommendation": "<1-2 sentences: what action the score implies>"
}}

Scoring zones:
- green (0-30): Decide now, low cognitive cost
- yellow (31-60): Use a decision framework, break into sub-decisions
- red (61-100): Schedule dedicated deep work, gather more information"""


def _compute_zone(score: int) -> CLIZone:
    if score <= 30:
        return CLIZone.GREEN
    elif score <= 60:
        return CLIZone.YELLOW
    return CLIZone.RED


async def _score_single_world(analysis: WorldAnalysis) -> CognitiveLoadScore:
    prompt = CLI_PROMPT.format(
        world_id=analysis.world_id,
        world_name=analysis.world_name,
        summary=analysis.summary,
        market=analysis.market_perspective.content,
        risk=analysis.risk_perspective.content,
        finance=analysis.finance_perspective.content,
        customer=analysis.customer_perspective.content,
    )

    response = await call_llm(
        zai_client,
        model=ZAI_MODEL,
        messages=[
            {"role": "system", "content": "You are a precise JSON generator. Output only valid JSON, no markdown fences."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
    )

    content = response.choices[0].message.content.strip()
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()

    data = json.loads(content)

    dimensions = [
        CLIDimension(
            name=d["name"],
            score=max(1, min(10, d["score"])),
            reasoning=d.get("reasoning", ""),
        )
        for d in data.get("dimensions", [])
    ]

    raw_composite = data.get("composite_score", 50)
    if not dimensions:
        composite = raw_composite
    else:
        # Weighted average: each dimension contributes equally, scaled to 0-100
        avg = sum(d.score for d in dimensions) / len(dimensions)
        composite = int(avg * 10)

    composite = max(0, min(100, composite))

    return CognitiveLoadScore(
        world_id=data.get("world_id", analysis.world_id),
        dimensions=dimensions,
        composite_score=composite,
        zone=_compute_zone(composite),
        recommendation=data.get("recommendation", ""),
    )


async def score_cognitive_load(analyses: list[WorldAnalysis]) -> list[CognitiveLoadScore]:
    """Stage 3: Score cognitive load for each world."""
    logger.info(f"Stage 3: Scoring cognitive load for {len(analyses)} worlds...")
    tasks = [_score_single_world(a) for a in analyses]
    results = await asyncio.gather(*tasks)
    logger.info("Cognitive load scoring complete.")
    return list(results)
