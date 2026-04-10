from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from models.schemas import (
    CognitiveLoadScore,
    DecompositionResult,
    ForecastData,
    SimulationMode,
    SimulationResult,
    StressTestResult,
    SynthesisReport,
    WorldAnalysis,
    WorldResult,
)

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "batik_demo.json"


@lru_cache(maxsize=1)
def load_demo_fixture() -> dict:
    with open(FIXTURE_PATH, encoding="utf-8") as fixture_file:
        return json.load(fixture_file)


def calculate_stress_tests(
    world_name: str,
    primary_market: str,
    forecast: ForecastData,
) -> list[StressTestResult]:
    market_key = primary_market.lower()
    if "indonesia" in market_key:
        market_factor = 1.0
    elif "thailand" in market_key:
        market_factor = 0.85
    else:
        market_factor = 1.2

    scenarios = [
        (
            "Compliance Cost Spike",
            -(forecast.total_revenue * (0.08 + 0.04 * market_factor)),
            0.04 + 0.02 * market_factor,
            f"{world_name} absorbs a sudden cross-border compliance markup, testing margin discipline.",
        ),
        (
            "Launch Delay",
            -(forecast.peak_daily * (12 + 4 * market_factor)),
            0.03 + 0.015 * market_factor,
            f"{world_name} loses early momentum if approvals and logistics slip by a few weeks.",
        ),
        (
            "Budget Cut",
            -(forecast.total_revenue * (0.06 + 0.03 * market_factor)),
            0.02 + 0.02 * market_factor,
            f"{world_name} must preserve revenue with leaner marketing and smaller inventory bets.",
        ),
    ]

    return [
        StressTestResult(
            label=label,
            revenue_delta=round(revenue_delta, 2),
            risk_delta=round(risk_delta, 3),
            summary=summary,
        )
        for label, revenue_delta, risk_delta, summary in scenarios
    ]


def build_simulation_result(
    *,
    query: str,
    language,
    mode: SimulationMode,
    decomposition: DecompositionResult,
    analyses: list[WorldAnalysis],
    cli_scores: list[CognitiveLoadScore],
    synthesis: SynthesisReport,
    forecast_cache: dict,
    world_forecast_map: dict[str, str],
) -> SimulationResult:
    worlds: list[WorldResult] = []

    for index, world_config in enumerate(decomposition.worlds):
        forecast_key = world_forecast_map.get(world_config.world_id)
        if not forecast_key or forecast_key not in forecast_cache:
            forecast_key = list(forecast_cache.keys())[index % len(forecast_cache)]

        forecast = ForecastData(**forecast_cache[forecast_key])
        stress_tests = calculate_stress_tests(
            world_name=world_config.world_name,
            primary_market=world_config.key_variables.get("primary_market", world_config.world_name),
            forecast=forecast,
        )

        worlds.append(
            WorldResult(
                config=world_config,
                analysis=analyses[index],
                cli_score=cli_scores[index],
                forecast=forecast,
                stress_tests=stress_tests,
            )
        )

    return SimulationResult(
        query=query,
        language=language,
        mode=mode,
        worlds=worlds,
        synthesis=synthesis,
    )
