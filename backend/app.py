from __future__ import annotations

import asyncio
import json
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse

from chat.session_engine import get_available_sample_datasets, stream_chat_session
from config import CORS_ORIGINS
from demo_fixture import build_simulation_result, load_demo_fixture
from forecasting.timesfm_engine import get_forecast_cache, precompute_forecasts
from models.schemas import (
    ChatRequest,
    CognitiveLoadScore,
    DecompositionResult,
    SSEStage,
    SimulationMode,
    SimulationRequest,
    SynthesisReport,
    WorldAnalysis,
)
from pipeline.cognitive_load import _score_single_world
from pipeline.decomposer import decompose_scenario
from pipeline.synthesizer import synthesize_report
from pipeline.world_analysis import _analyze_single_world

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
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


SCENARIO_MAP = {
    "world_a": "indonesia",
    "world_b": "thailand",
    "world_c": "dual",
}

# Demo mode is intentionally paced so judges can absorb each reveal.
DEMO_INITIAL_DELAY = 0.35
DEMO_WORLD_DELAY = 0.50
DEMO_STAGE_DELAY = 0.20
DEMO_FORECAST_DELAY = 0.40
DEMO_CLI_DELAY = 0.35
DEMO_SYNTH_DELAY = 0.40


def _sse_event(stage: str, data: dict | None = None, message: str | None = None):
    payload = {"stage": stage}
    if data is not None:
        payload["data"] = data
    if message is not None:
        payload["message"] = message
    return {"event": "message", "data": json.dumps(payload, default=str)}


def _load_fixture_components():
    fixture = load_demo_fixture()
    decomposition = DecompositionResult(**fixture["decomposition"])
    analyses = [WorldAnalysis(**analysis) for analysis in fixture["analyses"]]
    cli_scores = [CognitiveLoadScore(**score) for score in fixture["cli_scores"]]
    synthesis = SynthesisReport(**fixture["synthesis"])
    return fixture, decomposition, analyses, cli_scores, synthesis


def _build_world_forecast_map(worlds, forecast_cache: dict, explicit_map: dict[str, str] | None = None):
    forecast_keys = list(forecast_cache.keys())
    world_forecast_map: dict[str, str] = {}

    for index, world in enumerate(worlds):
        mapped = None
        if explicit_map:
            mapped = explicit_map.get(world.world_id)
        if not mapped:
            mapped = SCENARIO_MAP.get(world.world_id)
        if not mapped or mapped not in forecast_cache:
            mapped = forecast_keys[index % len(forecast_keys)]
        world_forecast_map[world.world_id] = mapped

    return world_forecast_map


async def _stream_demo_result(
    request: SimulationRequest,
    forecast_cache: dict,
    *,
    fallback_reason: str | None = None,
):
    fixture, decomposition, analyses, cli_scores, synthesis = _load_fixture_components()
    world_forecast_map = _build_world_forecast_map(
        decomposition.worlds,
        forecast_cache,
        explicit_map=fixture.get("world_forecast_map"),
    )
    result = build_simulation_result(
        query=fixture["query"],
        language=request.language,
        mode=SimulationMode.DEMO,
        decomposition=decomposition,
        analyses=analyses,
        cli_scores=cli_scores,
        synthesis=synthesis,
        forecast_cache=forecast_cache,
        world_forecast_map=world_forecast_map,
    )

    intro_message = fallback_reason or "Replaying the stage-ready batik benchmark."
    yield _sse_event(
        SSEStage.DECOMPOSING.value,
        data={
            "decomposition": decomposition.model_dump(),
            "mode": SimulationMode.DEMO.value,
        },
        message=intro_message,
    )
    await asyncio.sleep(DEMO_INITIAL_DELAY)

    yield _sse_event(
        SSEStage.ANALYZING_WORLDS.value,
        message="Replaying three benchmark futures, one path at a time...",
    )
    for index, analysis in enumerate(analyses):
        await asyncio.sleep(DEMO_WORLD_DELAY)
        yield _sse_event(
            SSEStage.ANALYZING_WORLDS.value,
            data={
                "world_partial": {
                    "index": index,
                    "analysis": analysis.model_dump(),
                }
            },
            message=f"{analysis.world_name} is ready.",
        )

    yield _sse_event(
        SSEStage.ANALYZING_WORLDS.value,
        data={"analyses": [analysis.model_dump() for analysis in analyses]},
        message="All benchmark world debates are ready.",
    )
    await asyncio.sleep(DEMO_STAGE_DELAY)

    yield _sse_event(
        SSEStage.SCORING.value,
        message="Loading benchmark forecast curves for each path...",
    )
    for index, world in enumerate(result.worlds):
        await asyncio.sleep(DEMO_FORECAST_DELAY)
        yield _sse_event(
            SSEStage.SCORING.value,
            data={
                "forecast_partial": {
                    "index": index,
                    "forecast": world.forecast.model_dump(),
                }
            },
            message=f"Benchmark forecast ready for {world.analysis.world_name}.",
        )

    yield _sse_event(
        SSEStage.SCORING.value,
        message="Forecast benchmarks are ready. Now scoring decision load and stress response...",
    )
    await asyncio.sleep(DEMO_STAGE_DELAY)

    for index, score in enumerate(cli_scores):
        await asyncio.sleep(DEMO_CLI_DELAY)
        yield _sse_event(
            SSEStage.SCORING.value,
            data={
                "cli_partial": {
                    "index": index,
                    "score": score.model_dump(),
                    "stress_tests": [test.model_dump() for test in result.worlds[index].stress_tests],
                }
            },
            message=f"Decision load ready for {analyses[index].world_name}.",
        )

    yield _sse_event(
        SSEStage.SCORING.value,
        data={"cli_scores": [score.model_dump() for score in cli_scores]},
        message="All decision-load scores are ready.",
    )
    await asyncio.sleep(DEMO_STAGE_DELAY)

    yield _sse_event(
        SSEStage.SYNTHESIZING.value,
        message="Finalizing the benchmark recommendation...",
    )
    await asyncio.sleep(DEMO_SYNTH_DELAY)

    yield _sse_event(
        SSEStage.DONE.value,
        data=result.model_dump(),
        message=fallback_reason or "Stage-ready demo complete.",
    )


async def _run_live_pipeline(request: SimulationRequest, forecast_cache: dict):
    yield _sse_event(
        SSEStage.DECOMPOSING.value,
        message="Decomposing your business scenario...",
    )

    decomposition = await decompose_scenario(request.query)
    yield _sse_event(
        SSEStage.DECOMPOSING.value,
        data={
            "decomposition": decomposition.model_dump(),
            "mode": SimulationMode.LIVE.value,
        },
        message="Scenario decomposed into three futures.",
    )

    yield _sse_event(
        SSEStage.ANALYZING_WORLDS.value,
        message="Analyzing three parallel futures...",
    )

    async def _run_world_analysis(index: int):
        return index, await _analyze_single_world(request.query, decomposition.worlds[index])

    analysis_tasks = [
        asyncio.create_task(_run_world_analysis(index))
        for index in range(len(decomposition.worlds))
    ]
    analyses: list[WorldAnalysis | None] = [None] * len(decomposition.worlds)

    for task in asyncio.as_completed(analysis_tasks):
        index, analysis = await task
        analyses[index] = analysis
        yield _sse_event(
            SSEStage.ANALYZING_WORLDS.value,
            data={
                "world_partial": {
                    "index": index,
                    "analysis": analysis.model_dump(),
                }
            },
            message=f"{analysis.world_name} analysis ready.",
        )

    world_analyses = [analysis for analysis in analyses if analysis is not None]
    yield _sse_event(
        SSEStage.ANALYZING_WORLDS.value,
        data={"analyses": [analysis.model_dump() for analysis in world_analyses]},
        message="World analyses complete.",
    )

    yield _sse_event(
        SSEStage.SCORING.value,
        message="Scoring cognitive load for each path...",
    )

    async def _run_cli_score(index: int):
        return index, await _score_single_world(world_analyses[index])

    score_tasks = [
        asyncio.create_task(_run_cli_score(index))
        for index in range(len(world_analyses))
    ]
    cli_scores: list[CognitiveLoadScore | None] = [None] * len(world_analyses)

    for task in asyncio.as_completed(score_tasks):
        index, score = await task
        cli_scores[index] = score
        yield _sse_event(
            SSEStage.SCORING.value,
            data={
                "cli_partial": {
                    "index": index,
                    "score": score.model_dump(),
                }
            },
            message=f"Cognitive load ready for {world_analyses[index].world_name}.",
        )

    final_scores = [score for score in cli_scores if score is not None]
    yield _sse_event(
        SSEStage.SCORING.value,
        data={"cli_scores": [score.model_dump() for score in final_scores]},
        message="Cognitive load scoring complete.",
    )

    yield _sse_event(
        SSEStage.SYNTHESIZING.value,
        message="Synthesizing the final recommendation...",
    )
    synthesis = await synthesize_report(
        world_analyses,
        forecast_cache,
        final_scores,
        request.language,
    )

    result = build_simulation_result(
        query=request.query,
        language=request.language,
        mode=SimulationMode.LIVE,
        decomposition=decomposition,
        analyses=world_analyses,
        cli_scores=final_scores,
        synthesis=synthesis,
        forecast_cache=forecast_cache,
        world_forecast_map=_build_world_forecast_map(decomposition.worlds, forecast_cache),
    )

    yield _sse_event(
        SSEStage.DONE.value,
        data=result.model_dump(),
        message="Live simulation complete.",
    )


@app.post("/api/simulate")
async def simulate(request: SimulationRequest):
    """Run the ForkCast simulation pipeline, streaming progress via SSE."""

    async def event_generator():
        forecast_cache = get_forecast_cache()

        if request.mode == SimulationMode.DEMO:
            async for event in _stream_demo_result(request, forecast_cache):
                yield event
            return

        try:
            async for event in _run_live_pipeline(request, forecast_cache):
                yield event
        except Exception as exc:
            logger.exception("Live pipeline failed, switching to demo fixture.")
            fallback_message = (
                "Live analysis hit an upstream issue, so ForkCast switched to the "
                "stage-ready batik demo."
            )
            async for event in _stream_demo_result(
                request,
                forecast_cache,
                fallback_reason=fallback_message,
            ):
                yield event

    return EventSourceResponse(event_generator())


@app.post("/api/chat")
async def chat(request: ChatRequest):
    """Primary chat-first SSE endpoint for the ForkCast copilot cockpit."""

    async def event_generator():
        forecast_cache = get_forecast_cache()
        try:
            async for event in stream_chat_session(request, forecast_cache):
                yield event
        except Exception as exc:
            logger.exception("Chat session failed.")
            yield _sse_event(
                "error",
                message=str(exc),
            )

    return EventSourceResponse(event_generator())


@app.get("/api/sample-datasets")
async def sample_datasets():
    return [dataset.model_dump() for dataset in get_available_sample_datasets()]


@app.get("/api/forecasts")
async def get_forecasts():
    """Return pre-computed forecast data for all scenarios."""
    return get_forecast_cache()


@app.get("/api/health")
async def health():
    forecast_cache = get_forecast_cache()
    sample = next(iter(forecast_cache.values()), {})
    return {
        "status": "healthy",
        "forecasts_loaded": len(forecast_cache) > 0,
        "scenarios": list(forecast_cache.keys()),
        "forecast_source": sample.get("source"),
        "demo_fixture_loaded": bool(load_demo_fixture()),
        "sample_datasets": [dataset.id for dataset in get_available_sample_datasets()],
        "allowed_origins": CORS_ORIGINS,
    }
