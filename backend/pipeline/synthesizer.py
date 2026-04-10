from __future__ import annotations

import json
import logging
from config import call_reasoning_model
from models.schemas import (
    WorldAnalysis,
    CognitiveLoadScore,
    SynthesisReport,
    Language,
)

logger = logging.getLogger(__name__)

SYNTHESIS_PROMPT = """You are a senior business strategist creating a final recommendation report.

Combine the following multi-perspective analyses, quantitative forecasts, and cognitive load scores into a clear, actionable recommendation.

{language_instruction}

WORLD ANALYSES:
{world_analyses}

QUANTITATIVE FORECASTS (90-day, in MYR):
{forecasts}

COGNITIVE LOAD SCORES:
{cli_scores}

Respond ONLY with valid JSON:
{{
  "recommended_path": "<which world/path is recommended>",
  "confidence": "<high|medium|low>",
  "executive_summary": "<3-4 sentence summary of the recommendation and why>",
  "detailed_reasoning": "<2-3 paragraphs explaining the analysis, trade-offs, and rationale>",
  "key_risks": [
    "<risk 1>",
    "<risk 2>",
    "<risk 3>"
  ],
  "next_steps": [
    "<concrete next step 1>",
    "<concrete next step 2>",
    "<concrete next step 3>",
    "<concrete next step 4>"
  ]
}}"""

LANGUAGE_INSTRUCTIONS = {
    Language.EN: "Write the report in English.",
    Language.MS: "Write the report in Bahasa Melayu (Malay).",
    Language.ID: "Write the report in Bahasa Indonesia.",
    Language.TH: "Write the report in Thai (ภาษาไทย).",
    Language.VI: "Write the report in Vietnamese (Tiếng Việt).",
    Language.ZH: "Write the report in Simplified Chinese (简体中文).",
}


def _format_world_analyses(analyses: list[WorldAnalysis]) -> str:
    parts = []
    for a in analyses:
        parts.append(
            f"--- {a.world_name} ---\n"
            f"Summary: {a.summary}\n"
            f"Debate takeaway: {a.debate_takeaway}\n"
            f"Market: {a.market_perspective.content}\n"
            f"Risk: {a.risk_perspective.content}\n"
            f"Finance: {a.finance_perspective.content}\n"
            f"Customer: {a.customer_perspective.content}\n"
            f"Action steps: {', '.join(a.action_steps)}"
        )
    return "\n\n".join(parts)


def _format_forecasts(forecast_cache: dict) -> str:
    parts = []
    for name, fc in forecast_cache.items():
        parts.append(
            f"--- {name.title()} ---\n"
            f"Total projected revenue: RM {fc['total_revenue']:,.0f}\n"
            f"Best case (P90): RM {fc['best_case_total']:,.0f}\n"
            f"Worst case (P10): RM {fc['worst_case_total']:,.0f}\n"
            f"Peak daily: RM {fc['peak_daily']:,.0f}\n"
            f"Risk score: {fc['risk_score']:.2f}"
        )
    return "\n\n".join(parts)


def _format_cli_scores(scores: list[CognitiveLoadScore]) -> str:
    parts = []
    for s in scores:
        parts.append(
            f"--- {s.world_id} ---\n"
            f"Composite: {s.composite_score}/100 ({s.zone.value})\n"
            f"Recommendation: {s.recommendation}"
        )
    return "\n\n".join(parts)


async def synthesize_report(
    analyses: list[WorldAnalysis],
    forecast_cache: dict,
    cli_scores: list[CognitiveLoadScore],
    language: Language = Language.EN,
    *,
    return_route: bool = False,
):
    """Stage 4: Combine everything into a final recommendation."""
    logger.info("Stage 4: Synthesizing final report...")

    prompt = SYNTHESIS_PROMPT.format(
        language_instruction=LANGUAGE_INSTRUCTIONS.get(language, LANGUAGE_INSTRUCTIONS[Language.EN]),
        world_analyses=_format_world_analyses(analyses),
        forecasts=_format_forecasts(forecast_cache),
        cli_scores=_format_cli_scores(cli_scores),
    )

    outcome = await call_reasoning_model(
        messages=[
            {"role": "system", "content": "You are a precise JSON generator. Output only valid JSON, no markdown fences."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.5,
    )

    content = outcome.response.choices[0].message.content.strip()
    if content.startswith("```"):
        content = content.split("\n", 1)[1]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()

    data = json.loads(content)

    report = SynthesisReport(
        recommended_path=data.get("recommended_path", ""),
        confidence=data.get("confidence", "medium"),
        executive_summary=data.get("executive_summary", ""),
        detailed_reasoning=data.get("detailed_reasoning", ""),
        key_risks=data.get("key_risks", []),
        next_steps=data.get("next_steps", []),
    )

    logger.info("Synthesis complete.")
    if return_route:
        return report, outcome.model
    return report
