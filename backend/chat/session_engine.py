from __future__ import annotations

import asyncio
import json
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import uuid4

import numpy as np
import pandas as pd

from chat.forecasting import SeriesBundle, build_forecasts_from_series, estimate_forecast_quality
from chat.sales_parser import ParsedSalesData, parse_sales_data_text
from data.sample_datasets import list_sample_datasets, load_sample_dataset
from demo_fixture import build_simulation_result, load_demo_fixture
from models.schemas import (
    AgentTraceStatus,
    AgentTraceStep,
    ChatMessage,
    ChatMessageRole,
    ChatMode,
    ChatRequest,
    ChatSSEStage,
    ChatSessionResult,
    Citation,
    CognitiveLoadScore,
    DecompositionResult,
    ObservedVariable,
    Perspective,
    SimulationMode,
    SynthesisReport,
    VariableSource,
    WorldAnalysis,
    WorldConfig,
)
from pipeline.cognitive_load import _score_single_world
from pipeline.decomposer import decompose_scenario
from pipeline.synthesizer import synthesize_report
from pipeline.world_analysis import _analyze_single_world
from research.exa_client import search_market_context

SESSION_STORE: dict[str, ChatSessionResult] = {}
SCENARIO_MAP = {
    "world_a": "indonesia",
    "world_b": "thailand",
    "world_c": "dual",
}


@dataclass
class SessionArtifacts:
    conversation_id: str
    messages: list[ChatMessage]
    observed_variables: list[ObservedVariable]
    citations: list[Citation]
    agent_trace: list[AgentTraceStep]
    sales_input_source: str


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _chat_event(stage: str, data: dict | None = None, message: str | None = None):
    payload = {"stage": stage}
    if data is not None:
        payload["data"] = data
    if message is not None:
        payload["message"] = message
    return {"event": "message", "data": json.dumps(payload, default=str)}


def _make_message(role: ChatMessageRole, content: str) -> ChatMessage:
    return ChatMessage(
        id=f"msg_{uuid4().hex[:10]}",
        role=role,
        content=content,
        timestamp=_now_iso(),
    )


def _make_trace(
    *,
    agent_name: str,
    status: AgentTraceStatus,
    summary: str,
    model: str | None = None,
    detail: str | None = None,
    citations: list[str] | None = None,
) -> AgentTraceStep:
    return AgentTraceStep(
        id=f"step_{uuid4().hex[:10]}",
        agent_name=agent_name,
        status=status,
        summary=summary,
        model=model,
        detail=detail,
        timestamp=_now_iso(),
        citations=citations or [],
    )


def _slugify(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return cleaned or uuid4().hex[:8]


def _extract_budget(message: str) -> str:
    match = re.search(r"(RM\s?[\d,]+|\$[\d,]+)", message, flags=re.IGNORECASE)
    return match.group(1).replace(" ", "") if match else "Unspecified"


def _extract_timeline(message: str) -> str:
    match = re.search(
        r"(\d+\s*(?:day|days|week|weeks|month|months|year|years))",
        message,
        flags=re.IGNORECASE,
    )
    return match.group(1) if match else "Next 6-12 months"


def _extract_markets(message: str) -> list[str]:
    markets = []
    for market in ["Indonesia", "Thailand", "Singapore", "Vietnam", "Philippines", "Malaysia"]:
        if market.lower() in message.lower():
            markets.append(market)
    if not markets:
        return ["Indonesia", "Thailand"]
    return markets


def _infer_product_type(message: str) -> str:
    patterns = [
        r"sell(?:er|ing)?\s+([a-z0-9\s-]+)",
        r"run\s+(?:a|an)\s+([a-z0-9\s-]+)",
    ]
    for pattern in patterns:
        match = re.search(pattern, message, flags=re.IGNORECASE)
        if match:
            return match.group(1).strip().rstrip(".?")
    return "Cross-border ecommerce catalogue"


def _infer_risk_tolerance(message: str) -> str:
    lowered = message.lower()
    if any(token in lowered for token in ["safe", "careful", "conservative", "low risk"]):
        return "low"
    if any(token in lowered for token in ["aggressive", "bold", "blitz", "high risk"]):
        return "high"
    return "medium"


def _series_trend_description(values: list[float]) -> str:
    if len(values) < 3:
        return "insufficient history"
    recent = np.mean(values[-3:])
    prior = np.mean(values[-6:-3]) if len(values) >= 6 else np.mean(values[:-3])
    if prior <= 0:
        return "stable"
    change = (recent - prior) / prior
    if change > 0.08:
        return "accelerating"
    if change > 0.02:
        return "improving"
    if change < -0.08:
        return "softening"
    if change < -0.02:
        return "slipping"
    return "stable"


def _variable(
    name: str,
    value: str,
    confidence: int,
    source_type: VariableSource,
    last_updated_agent: str,
    citation_urls: list[str] | None = None,
    note: str | None = None,
) -> ObservedVariable:
    return ObservedVariable(
        id=_slugify(name),
        name=name,
        value=value,
        confidence=confidence,
        source_type=source_type,
        last_updated_agent=last_updated_agent,
        citation_urls=citation_urls or [],
        note=note,
    )


def _base_variables(message: str) -> list[ObservedVariable]:
    markets = ", ".join(_extract_markets(message))
    return [
        _variable("Target markets", markets, 74, VariableSource.USER, "Coordinator Agent"),
        _variable("Budget", _extract_budget(message), 82, VariableSource.USER, "Coordinator Agent"),
        _variable("Timeline", _extract_timeline(message), 76, VariableSource.USER, "Coordinator Agent"),
        _variable("Product type", _infer_product_type(message), 68, VariableSource.AGENT_INFERENCE, "Strategy Agent"),
        _variable("Risk tolerance", _infer_risk_tolerance(message), 64, VariableSource.AGENT_INFERENCE, "Strategy Agent"),
    ]


def _variables_from_sales(parsed_sales: ParsedSalesData, source_type: VariableSource) -> list[ObservedVariable]:
    latest = parsed_sales.latest_value
    average = parsed_sales.average_value
    trend = _series_trend_description(parsed_sales.values)
    return [
        _variable(
            f"Current average {parsed_sales.granularity} {parsed_sales.metric}",
            f"{average:.0f}",
            91,
            source_type,
            "Sales Data Agent",
        ),
        _variable(
            f"Latest recorded {parsed_sales.metric}",
            f"{latest:.0f}",
            91,
            source_type,
            "Sales Data Agent",
        ),
        _variable(
            "Observed sales trend",
            trend,
            78,
            source_type,
            "Sales Data Agent",
        ),
        _variable(
            "Historical window",
            f"{parsed_sales.rows} {parsed_sales.granularity} rows",
            88,
            source_type,
            "Sales Data Agent",
        ),
    ]


def _variables_from_citations(citations: list[Citation]) -> list[ObservedVariable]:
    if not citations:
        return []

    return [
        _variable(
            "Evidence coverage",
            f"{len(citations)} external references",
            72,
            VariableSource.EXA,
            "Research Agent",
            citation_urls=[citation.url for citation in citations[:3]],
            note="fresh web evidence available",
        )
    ]


def _combine_variables(*groups: list[ObservedVariable]) -> list[ObservedVariable]:
    merged: dict[str, ObservedVariable] = {}
    for group in groups:
        for item in group:
            merged[item.id] = item
    return list(merged.values())


def _parsed_sales_to_series(parsed_sales: ParsedSalesData) -> SeriesBundle:
    return SeriesBundle(
        values=np.array(parsed_sales.values, dtype=float),
        dates=pd.to_datetime(parsed_sales.dates),
        metric=parsed_sales.metric,
        source_label=parsed_sales.source_label,
    )


def _context_query(
    request: ChatRequest,
    variables: list[ObservedVariable],
    citations: list[Citation],
) -> str:
    variable_lines = "\n".join(f"- {item.name}: {item.value}" for item in variables[:8])
    citation_lines = "\n".join(f"- {item.title}: {item.snippet}" for item in citations[:3])
    sections = [request.message, "Observed variables:\n" + variable_lines]
    if citation_lines:
        sections.append("Fresh web evidence:\n" + citation_lines)
    return "\n\n".join(sections)


def _heuristic_decomposition(message: str) -> DecompositionResult:
    markets = _extract_markets(message)
    primary_market = markets[0]
    secondary_market = markets[1] if len(markets) > 1 else "Thailand"
    product_type = _infer_product_type(message)

    worlds = [
        WorldConfig(
            world_id="world_a",
            world_name=f"{primary_market} Focus",
            description=f"Concentrate the launch in {primary_market} first to keep operations focused and learn one market deeply before scaling wider.",
            key_variables={
                "primary_market": primary_market,
                "investment_split": "60% launch market, 20% ops, 20% reserve",
                "timeline": _extract_timeline(message),
                "key_risk": "Execution slips if localization and logistics are under-scoped",
            },
            growth_scenario="baseline",
        ),
        WorldConfig(
            world_id="world_b",
            world_name=f"{secondary_market} Premium Entry",
            description=f"Enter {secondary_market} with a tighter, margin-conscious offer that prioritizes positioning and cleaner execution over raw speed.",
            key_variables={
                "primary_market": secondary_market,
                "investment_split": "50% launch, 25% content, 25% reserve",
                "timeline": _extract_timeline(message),
                "key_risk": "Demand ramps slower than the team expects",
            },
            growth_scenario="baseline",
        ),
        WorldConfig(
            world_id="world_c",
            world_name=f"{primary_market} + {secondary_market} Parallel Launch",
            description=f"Run a two-market launch to maximize demand discovery early, accepting the higher coordination cost that comes with simultaneous execution.",
            key_variables={
                "primary_market": f"{primary_market} and {secondary_market}",
                "investment_split": "40% market A, 40% market B, 20% reserve",
                "timeline": _extract_timeline(message),
                "key_risk": "Complexity compounds across inventory, localization, and campaign coordination",
            },
            growth_scenario="optimistic",
        ),
    ]

    return DecompositionResult(
        original_query=message,
        market=", ".join(markets),
        budget=_extract_budget(message),
        timeline=_extract_timeline(message),
        product_type=product_type,
        risk_tolerance=_infer_risk_tolerance(message),
        worlds=worlds,
    )


def _heuristic_analysis(world: WorldConfig, message: str) -> WorldAnalysis:
    world_name = world.world_name
    key_risk = world.key_variables.get("key_risk", "Execution variance")
    market = world.key_variables.get("primary_market", world_name)
    return WorldAnalysis(
        world_id=world.world_id,
        world_name=world_name,
        summary=f"{world_name} balances revenue ambition against execution load for this merchant scenario. It keeps the core story focused on winning a clear path instead of spreading decisions everywhere at once.",
        market_perspective=Perspective(
            role="Market Expert",
            title="Demand visibility",
            content=f"{market} provides a credible demand surface for {_infer_product_type(message).lower()}, but success depends on how fast the catalogue, pricing, and merchandising are localized.",
        ),
        risk_perspective=Perspective(
            role="Regulatory Advisor",
            title="Operational guardrails",
            content=f"The biggest risk is {key_risk.lower()}. This path works best when logistics, returns, and compliance are sequenced before spend accelerates.",
        ),
        finance_perspective=Perspective(
            role="Financial Analyst",
            title="Budget discipline",
            content="This world can create a usable learning loop for a small merchant, but only if the first budget tranche is tied to measurable weekly checkpoints.",
        ),
        customer_perspective=Perspective(
            role="Target Customer",
            title="Localized buyer expectations",
            content="Customers respond better when the offer feels natively merchandised to the market instead of repurposed from a generic export listing.",
        ),
        action_steps=[
            "Choose a narrow starter catalogue and define price guardrails before launch.",
            "Lock localization, shipping, and returns assumptions before growth spend scales.",
            "Review conversion, repeat intent, and delivery performance every week.",
        ],
        debate_takeaway=f"{world_name} is attractive if the team can protect focus while managing {key_risk.lower()}.",
    )


def _heuristic_cli(analysis: WorldAnalysis) -> CognitiveLoadScore:
    lowered = analysis.world_name.lower()
    if "parallel" in lowered or "dual" in lowered:
        scores = [8, 8, 7, 8, 7, 7, 8, 7]
    elif "premium" in lowered:
        scores = [5, 6, 5, 4, 5, 4, 4, 6]
    else:
        scores = [6, 6, 5, 6, 6, 5, 5, 5]

    labels = [
        "Decision Complexity",
        "Uncertainty Level",
        "Information Density",
        "Time Pressure",
        "Emotional Stakes",
        "Reversibility",
        "Stakeholder Complexity",
        "Domain Novelty",
    ]
    dimensions = [
        {
            "name": label,
            "score": score,
            "reasoning": f"{analysis.world_name} keeps {label.lower()} at a {'high' if score >= 7 else 'moderate'} level.",
        }
        for label, score in zip(labels, scores)
    ]

    composite = int(sum(scores) / len(scores) * 10)
    zone = "green" if composite <= 30 else "yellow" if composite <= 60 else "red"
    return CognitiveLoadScore(
        world_id=analysis.world_id,
        dimensions=dimensions,
        composite_score=composite,
        zone=zone,
        recommendation="Break the path into weekly checkpoints before adding more spend or markets.",
    )


def _heuristic_synthesis(worlds) -> SynthesisReport:
    ranked = sorted(
        worlds,
        key=lambda world: world.forecast.total_revenue - (world.cli_score.composite_score * 2200),
        reverse=True,
    )
    winner = ranked[0]
    return SynthesisReport(
        recommended_path=winner.config.world_name,
        confidence="medium",
        executive_summary=f"{winner.config.world_name} is the strongest live recommendation because it preserves upside while keeping coordination load within reach for a small team.",
        detailed_reasoning="ForkCast weighted the projected revenue profile, downside band, and decision-load score together. The winning path is not simply the one with the highest upside; it is the one most likely to survive execution without draining recovery capital too early.",
        key_risks=[
            "Localization quality may lag campaign demand.",
            "Cross-border operations can create hidden delays.",
            "A wide catalogue can blur the first learning loop.",
        ],
        next_steps=[
            "Choose the first market thesis and freeze a starter catalogue.",
            "Define weekly stop-loss and scale-up triggers before launch.",
            "Use the first 30 days to validate conversion, delivery, and repeat demand.",
        ],
    )


def _build_chat_result(
    *,
    conversation_id: str,
    request: ChatRequest,
    messages: list[ChatMessage],
    observed_variables: list[ObservedVariable],
    citations: list[Citation],
    agent_trace: list[AgentTraceStep],
    simulation_result,
    forecast_quality,
    sales_input_source: str,
    decomposition: DecompositionResult | None,
) -> ChatSessionResult:
    return ChatSessionResult(
        conversation_id=conversation_id,
        query=request.message,
        language=request.language,
        mode=request.mode,
        messages=messages,
        observed_variables=observed_variables,
        citations=citations,
        agent_trace=agent_trace,
        worlds=simulation_result.worlds,
        synthesis=simulation_result.synthesis,
        forecast_quality=forecast_quality,
        sales_input_source=sales_input_source,
        decomposition=decomposition,
    )


def _make_benchmark_result(
    request: ChatRequest,
    forecast_cache: dict,
    conversation_id: str,
    messages: list[ChatMessage],
    observed_variables: list[ObservedVariable],
    citations: list[Citation],
    agent_trace: list[AgentTraceStep],
) -> ChatSessionResult:
    fixture = load_demo_fixture()
    decomposition = DecompositionResult(**fixture["decomposition"])
    analyses = [WorldAnalysis(**item) for item in fixture["analyses"]]
    cli_scores = [CognitiveLoadScore(**item) for item in fixture["cli_scores"]]
    synthesis = SynthesisReport(**fixture["synthesis"])
    result = build_simulation_result(
        query=fixture["query"],
        language=request.language,
        mode=SimulationMode.DEMO,
        decomposition=decomposition,
        analyses=analyses,
        cli_scores=cli_scores,
        synthesis=synthesis,
        forecast_cache=forecast_cache,
        world_forecast_map=fixture["world_forecast_map"],
    )

    benchmark_messages = messages + [
        _make_message(
            ChatMessageRole.ASSISTANT,
            "Benchmark replay loaded. This is a stage-ready precomputed scenario used when you want a reliable, judge-safe walkthrough.",
        )
    ]
    return _build_chat_result(
        conversation_id=conversation_id,
        request=request,
        messages=benchmark_messages,
        observed_variables=observed_variables,
        citations=citations,
        agent_trace=agent_trace,
        simulation_result=result,
        forecast_quality=estimate_forecast_quality(series=None, citations_count=len(citations)),
        sales_input_source="benchmark_replay",
        decomposition=decomposition,
    )


def _conversation_seed(request: ChatRequest, conversation_id: str) -> list[ChatMessage]:
    previous_session = SESSION_STORE.get(conversation_id)
    previous_messages = previous_session.messages if previous_session else []
    return previous_messages + [_make_message(ChatMessageRole.USER, request.message)]


def get_available_sample_datasets():
    return list_sample_datasets()


async def stream_chat_session(request: ChatRequest, forecast_cache: dict):
    conversation_id = request.conversation_id or f"conv_{uuid4().hex[:10]}"
    messages = _conversation_seed(request, conversation_id)
    observed_variables = _base_variables(request.message)
    citations: list[Citation] = []
    agent_trace: list[AgentTraceStep] = []
    sales_input_source = "none"
    parsed_sales: ParsedSalesData | None = None
    series_bundle: SeriesBundle | None = None

    yield _chat_event(
        ChatSSEStage.MESSAGE_PARTIAL.value,
        data={
            "conversation_id": conversation_id,
            "messages": [message.model_dump() for message in messages[-1:]],
            "mode": request.mode.value,
        },
        message="ForkCast Copilot is opening your session.",
    )

    coordinator_step = _make_trace(
        agent_name="Coordinator Agent",
        status=AgentTraceStatus.COMPLETE,
        summary="Mapped the latest prompt into a live decision session.",
        model="forkcast-session-router",
    )
    agent_trace.append(coordinator_step)
    yield _chat_event(
        ChatSSEStage.AGENT_STEP.value,
        data={"agent_step": coordinator_step.model_dump()},
        message=coordinator_step.summary,
    )

    if request.sample_dataset_id:
        dataset, frame = load_sample_dataset(request.sample_dataset_id)
        sample_text = frame.to_csv(index=False)
        parsed_sales = parse_sales_data_text(sample_text, source_label=dataset.label)
        series_bundle = _parsed_sales_to_series(parsed_sales)
        sales_input_source = f"sample:{dataset.id}"
        sample_citation = Citation(
            id=f"sample-{dataset.id}",
            title=dataset.label,
            url=dataset.source_url,
            source=dataset.source_label,
            snippet=dataset.description,
            freshness="sample dataset",
            published_at=None,
        )
        citations.append(sample_citation)
        observed_variables = _combine_variables(
            observed_variables,
            _variables_from_sales(parsed_sales, VariableSource.SAMPLE_DATA),
        )
        sample_step = _make_trace(
            agent_name="Sales Data Agent",
            status=AgentTraceStatus.COMPLETE,
            summary=f"Loaded {dataset.label} to bootstrap the live forecast session.",
            model="sample-dataset-loader",
            detail=f"{dataset.rows} rows at {dataset.frequency} frequency.",
            citations=[dataset.source_url],
        )
        agent_trace.append(sample_step)
        yield _chat_event(
            ChatSSEStage.SAMPLE_LOADED.value,
            data={
                "sample_dataset": dataset.model_dump(),
                "sales_input_source": sales_input_source,
                "citations": [sample_citation.model_dump()],
            },
            message=f"Loaded {dataset.label}.",
        )
        yield _chat_event(
            ChatSSEStage.AGENT_STEP.value,
            data={"agent_step": sample_step.model_dump()},
            message=sample_step.summary,
        )

    if request.sales_data_text:
        parsed_sales = parse_sales_data_text(request.sales_data_text, source_label="Pasted sales data")
        series_bundle = _parsed_sales_to_series(parsed_sales)
        sales_input_source = "pasted_sales_data" if sales_input_source == "none" else f"{sales_input_source}+pasted"
        observed_variables = _combine_variables(
            observed_variables,
            _variables_from_sales(parsed_sales, VariableSource.SALES_PARSE),
        )
        sales_step = _make_trace(
            agent_name="Sales Data Agent",
            status=AgentTraceStatus.COMPLETE,
            summary="Parsed the pasted sales history and normalized a forecast-ready time series.",
            model="csv-table-parser",
            detail=f"{parsed_sales.rows} rows detected with {parsed_sales.granularity} spacing.",
        )
        agent_trace.append(sales_step)
        yield _chat_event(
            ChatSSEStage.SALES_PARSED.value,
            data={
                "sales_data": {
                    "rows": parsed_sales.rows,
                    "metric": parsed_sales.metric,
                    "granularity": parsed_sales.granularity,
                    "latest_value": parsed_sales.latest_value,
                    "average_value": parsed_sales.average_value,
                },
                "sales_input_source": sales_input_source,
            },
            message="Sales data parsed and normalized.",
        )
        yield _chat_event(
            ChatSSEStage.AGENT_STEP.value,
            data={"agent_step": sales_step.model_dump()},
            message=sales_step.summary,
        )

    yield _chat_event(
        ChatSSEStage.VARIABLES_UPDATED.value,
        data={"observed_variables": [item.model_dump() for item in observed_variables]},
        message="Business variables extracted from the prompt and available data.",
    )

    if request.mode == ChatMode.BENCHMARK:
        benchmark_step = _make_trace(
            agent_name="Coordinator Agent",
            status=AgentTraceStatus.COMPLETE,
            summary="Switched the session into stage-safe benchmark replay mode.",
            model="benchmark-replay",
        )
        agent_trace.append(benchmark_step)
        result = _make_benchmark_result(
            request=request,
            forecast_cache=forecast_cache,
            conversation_id=conversation_id,
            messages=messages,
            observed_variables=observed_variables,
            citations=citations,
            agent_trace=agent_trace,
        )
        SESSION_STORE[conversation_id] = result
        yield _chat_event(
            ChatSSEStage.DONE.value,
            data=result.model_dump(),
            message="Benchmark replay complete.",
        )
        return

    research_market = ", ".join(_extract_markets(request.message))
    citations.extend(await search_market_context(request.message, research_market))
    observed_variables = _combine_variables(
        observed_variables,
        _variables_from_citations(citations),
    )
    research_step = _make_trace(
        agent_name="Research Agent",
        status=AgentTraceStatus.COMPLETE if citations else AgentTraceStatus.WARNING,
        summary="Pulled fresh external evidence to ground the scenario assumptions." if citations else "No live Exa evidence was available, so the session continued with internal variables and any loaded sample data.",
        model="exa-search" if citations else "exa-unavailable",
        citations=[citation.url for citation in citations[:3]],
    )
    agent_trace.append(research_step)
    yield _chat_event(
        ChatSSEStage.RESEARCH_READY.value,
        data={"citations": [citation.model_dump() for citation in citations]},
        message=research_step.summary,
    )
    yield _chat_event(
        ChatSSEStage.AGENT_STEP.value,
        data={"agent_step": research_step.model_dump()},
        message=research_step.summary,
    )
    yield _chat_event(
        ChatSSEStage.VARIABLES_UPDATED.value,
        data={"observed_variables": [item.model_dump() for item in observed_variables]},
        message="Variables updated with research coverage and data confidence.",
    )

    live_query = _context_query(request, observed_variables, citations)

    try:
        decomposition, decomposition_model = await decompose_scenario(live_query, return_route=True)
    except Exception:
        decomposition = _heuristic_decomposition(request.message)
        decomposition_model = "heuristic-fallback"

    strategy_step = _make_trace(
        agent_name="Strategy Agent",
        status=AgentTraceStatus.COMPLETE,
        summary="Created three parallel futures from the latest merchant context.",
        model=decomposition_model,
    )
    agent_trace.append(strategy_step)
    yield _chat_event(
        ChatSSEStage.AGENT_STEP.value,
        data={"agent_step": strategy_step.model_dump()},
        message=strategy_step.summary,
    )
    yield _chat_event(
        ChatSSEStage.MESSAGE_PARTIAL.value,
        data={
            "conversation_id": conversation_id,
            "decomposition": decomposition.model_dump(),
        },
        message="Three worlds are taking shape.",
    )

    async def _run_world(index: int, world: WorldConfig):
        try:
            analysis, model_name = await _analyze_single_world(live_query, world, return_route=True)
        except Exception:
            analysis = _heuristic_analysis(world, request.message)
            model_name = "heuristic-fallback"
        return index, analysis, model_name

    world_tasks = [
        asyncio.create_task(_run_world(index, world))
        for index, world in enumerate(decomposition.worlds)
    ]
    analyses: list[WorldAnalysis | None] = [None] * len(decomposition.worlds)

    for task in asyncio.as_completed(world_tasks):
        index, analysis, model_name = await task
        analyses[index] = analysis
        world_step = _make_trace(
            agent_name=f"World Agent {index + 1}",
            status=AgentTraceStatus.COMPLETE,
            summary=f"Finished {analysis.world_name}.",
            model=model_name,
        )
        agent_trace.append(world_step)
        yield _chat_event(
            ChatSSEStage.AGENT_STEP.value,
            data={"agent_step": world_step.model_dump()},
            message=world_step.summary,
        )
        yield _chat_event(
            ChatSSEStage.WORLD_PARTIAL.value,
            data={
                "world_partial": {
                    "index": index,
                    "analysis": analysis.model_dump(),
                }
            },
            message=f"{analysis.world_name} is ready.",
        )

    final_analyses = [analysis for analysis in analyses if analysis is not None]
    session_forecasts = build_forecasts_from_series(series_bundle) if series_bundle is not None else forecast_cache

    for index, world in enumerate(decomposition.worlds):
        forecast_key = SCENARIO_MAP.get(world.world_id, "indonesia")
        forecast = session_forecasts.get(forecast_key) or next(iter(session_forecasts.values()))
        yield _chat_event(
            ChatSSEStage.FORECAST_PARTIAL.value,
            data={
                "forecast_partial": {
                    "index": index,
                    "forecast": forecast,
                }
            },
            message=f"Forecast ready for {world.world_name}.",
        )

    async def _run_cli(index: int, analysis: WorldAnalysis):
        try:
            score, model_name = await _score_single_world(analysis, return_route=True)
        except Exception:
            score = _heuristic_cli(analysis)
            model_name = "heuristic-fallback"
        return index, score, model_name

    cli_tasks = [
        asyncio.create_task(_run_cli(index, analysis))
        for index, analysis in enumerate(final_analyses)
    ]
    cli_scores: list[CognitiveLoadScore | None] = [None] * len(final_analyses)

    for task in asyncio.as_completed(cli_tasks):
        index, score, model_name = await task
        cli_scores[index] = score
        cli_step = _make_trace(
            agent_name=f"World Agent {index + 1}",
            status=AgentTraceStatus.COMPLETE,
            summary=f"Scored the decision load for {final_analyses[index].world_name}.",
            model=model_name,
        )
        agent_trace.append(cli_step)
        yield _chat_event(
            ChatSSEStage.AGENT_STEP.value,
            data={"agent_step": cli_step.model_dump()},
            message=cli_step.summary,
        )
        yield _chat_event(
            ChatSSEStage.CLI_PARTIAL.value,
            data={
                "cli_partial": {
                    "index": index,
                    "score": score.model_dump(),
                }
            },
            message=f"Cognitive load ready for {final_analyses[index].world_name}.",
        )

    final_scores = [score for score in cli_scores if score is not None]
    simulation_result = build_simulation_result(
        query=request.message,
        language=request.language,
        mode=SimulationMode.LIVE,
        decomposition=decomposition,
        analyses=final_analyses,
        cli_scores=final_scores,
        synthesis=SynthesisReport(
            recommended_path="",
            confidence="medium",
            executive_summary="",
            detailed_reasoning="",
            key_risks=[],
            next_steps=[],
        ),
        forecast_cache=session_forecasts,
        world_forecast_map={world.world_id: SCENARIO_MAP.get(world.world_id, "indonesia") for world in decomposition.worlds},
    )

    try:
        synthesis, synthesis_model = await synthesize_report(
            final_analyses,
            session_forecasts,
            final_scores,
            request.language,
            return_route=True,
        )
    except Exception:
        synthesis = _heuristic_synthesis(simulation_result.worlds)
        synthesis_model = "heuristic-fallback"

    synthesis_step = _make_trace(
        agent_name="Synthesis Agent",
        status=AgentTraceStatus.COMPLETE,
        summary="Merged the world results into a final recommendation.",
        model=synthesis_model,
    )
    agent_trace.append(synthesis_step)
    yield _chat_event(
        ChatSSEStage.AGENT_STEP.value,
        data={"agent_step": synthesis_step.model_dump()},
        message=synthesis_step.summary,
    )

    simulation_result.synthesis = synthesis
    forecast_quality = estimate_forecast_quality(
        series=series_bundle,
        citations_count=len(citations),
    )
    assistant_message = _make_message(ChatMessageRole.ASSISTANT, synthesis.executive_summary)
    final_messages = messages + [assistant_message]

    result = _build_chat_result(
        conversation_id=conversation_id,
        request=request,
        messages=final_messages,
        observed_variables=observed_variables,
        citations=citations,
        agent_trace=agent_trace,
        simulation_result=simulation_result,
        forecast_quality=forecast_quality,
        sales_input_source=sales_input_source,
        decomposition=decomposition,
    )
    SESSION_STORE[conversation_id] = result

    yield _chat_event(
        ChatSSEStage.DONE.value,
        data=result.model_dump(),
        message="Live chat session complete.",
    )
