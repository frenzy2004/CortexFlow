from __future__ import annotations

import json
import logging
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse
from pydantic import ValidationError

from models.schemas import (
    SimulationRequest,
    SimulationResult,
    WorldResult,
    SSEStage,
    Language,
    ForecastData,
)
from forecasting.timesfm_engine import precompute_forecasts, get_forecast_cache
from pipeline.decomposer import decompose_scenario
from pipeline.world_analysis import analyze_worlds
from pipeline.cognitive_load import score_cognitive_load
from pipeline.synthesizer import synthesize_report

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting ForkCast backend...")
    logger.info("Pre-computing forecasts (this may take a moment)...")
    precompute_forecasts()
    logger.info("Forecasts ready. Backend is live.")
    yield
    logger.info("Shutting down ForkCast backend.")


app = FastAPI(
    title="ForkCast API",
    description="Parallel Futures Decision Simulator",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _sse_event(stage: str, data: dict | None = None, message: str | None = None):
    payload = {"stage": stage}
    if data is not None:
        payload["data"] = data
    if message is not None:
        payload["message"] = message
    return {"event": "message", "data": json.dumps(payload, default=str)}


SCENARIO_MAP = {
    "world_a": "indonesia",
    "world_b": "thailand",
    "world_c": "dual",
}


@app.post("/api/simulate")
async def simulate(request: SimulationRequest):
    """Run the full ForkCast simulation pipeline, streaming progress via SSE."""

    async def event_generator():
        try:
            # Stage 1: Decompose
            yield _sse_event(SSEStage.DECOMPOSING.value, message="Decomposing your business scenario...")
            decomposition = await decompose_scenario(request.query)
            yield _sse_event(
                SSEStage.DECOMPOSING.value,
                data={"decomposition": decomposition.model_dump()},
                message="Scenario decomposed into 3 parallel worlds.",
            )

            # Stage 2: Analyze worlds
            yield _sse_event(SSEStage.ANALYZING_WORLDS.value, message="Analyzing 3 parallel futures...")
            analyses = await analyze_worlds(request.query, decomposition.worlds)
            yield _sse_event(
                SSEStage.ANALYZING_WORLDS.value,
                data={"analyses": [a.model_dump() for a in analyses]},
                message="World analyses complete.",
            )

            # Stage 3: Score cognitive load
            yield _sse_event(SSEStage.SCORING.value, message="Scoring cognitive load for each path...")
            cli_scores = await score_cognitive_load(analyses)
            yield _sse_event(
                SSEStage.SCORING.value,
                data={"cli_scores": [s.model_dump() for s in cli_scores]},
                message="Cognitive load scoring complete.",
            )

            # Get pre-computed forecasts
            forecast_cache = get_forecast_cache()

            # Map world IDs to forecast scenarios
            world_forecasts = {}
            scenario_keys = list(forecast_cache.keys())
            for i, world in enumerate(decomposition.worlds):
                mapped = SCENARIO_MAP.get(world.world_id)
                if mapped and mapped in forecast_cache:
                    world_forecasts[world.world_id] = forecast_cache[mapped]
                elif i < len(scenario_keys):
                    world_forecasts[world.world_id] = forecast_cache[scenario_keys[i]]

            # Stage 4: Synthesize
            yield _sse_event(SSEStage.SYNTHESIZING.value, message="Synthesizing final recommendation...")
            synthesis = await synthesize_report(
                analyses, forecast_cache, cli_scores, request.language
            )

            # Build final result
            world_results = []
            for i, world_config in enumerate(decomposition.worlds):
                wid = world_config.world_id
                fc_data = world_forecasts.get(wid, list(forecast_cache.values())[i % len(forecast_cache)])
                world_results.append(
                    WorldResult(
                        config=world_config,
                        analysis=analyses[i],
                        cli_score=cli_scores[i],
                        forecast=ForecastData(**fc_data),
                    ).model_dump()
                )

            final = {
                "query": request.query,
                "language": request.language.value,
                "worlds": world_results,
                "synthesis": synthesis.model_dump(),
            }

            yield _sse_event(SSEStage.DONE.value, data=final, message="Simulation complete.")

        except Exception as e:
            logger.exception("Pipeline error")
            yield _sse_event(SSEStage.ERROR.value, message=str(e))

    return EventSourceResponse(event_generator())


@app.get("/api/forecasts")
async def get_forecasts():
    """Return pre-computed forecast data for all scenarios."""
    return get_forecast_cache()


@app.get("/api/health")
async def health():
    forecast_cache = get_forecast_cache()
    return {
        "status": "healthy",
        "forecasts_loaded": len(forecast_cache) > 0,
        "scenarios": list(forecast_cache.keys()),
    }
