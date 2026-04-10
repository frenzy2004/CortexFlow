from __future__ import annotations
from pydantic import BaseModel, Field
from enum import Enum
from typing import Literal


class Language(str, Enum):
    EN = "en"
    MS = "ms"
    ID = "id"
    TH = "th"
    VI = "vi"
    ZH = "zh"


class SimulationMode(str, Enum):
    LIVE = "live"
    DEMO = "demo"


class ChatMode(str, Enum):
    LIVE = "live"
    BENCHMARK = "benchmark"


class SimulationRequest(BaseModel):
    query: str = Field(..., min_length=10, max_length=2000)
    language: Language = Language.EN
    mode: SimulationMode = SimulationMode.LIVE


class ChatRequest(BaseModel):
    conversation_id: str | None = None
    message: str = Field(..., min_length=3, max_length=4000)
    language: Language = Language.EN
    mode: ChatMode = ChatMode.LIVE
    sales_data_text: str | None = None
    sample_dataset_id: str | None = None


# --- Stage 1: Decomposition ---

class WorldConfig(BaseModel):
    world_id: str
    world_name: str
    description: str
    key_variables: dict[str, str]
    growth_scenario: str  # "optimistic" | "baseline" | "pessimistic"

class DecompositionResult(BaseModel):
    original_query: str
    market: str
    budget: str
    timeline: str
    product_type: str
    risk_tolerance: str
    worlds: list[WorldConfig]


# --- Stage 2: World Analysis ---

class Perspective(BaseModel):
    role: str
    title: str
    content: str

class WorldAnalysis(BaseModel):
    world_id: str
    world_name: str
    summary: str
    market_perspective: Perspective
    risk_perspective: Perspective
    finance_perspective: Perspective
    customer_perspective: Perspective
    action_steps: list[str]
    debate_takeaway: str


# --- Stage 3: Cognitive Load ---

class CLIDimension(BaseModel):
    name: str
    score: int = Field(..., ge=1, le=10)
    reasoning: str

class CLIZone(str, Enum):
    GREEN = "green"
    YELLOW = "yellow"
    RED = "red"

class CognitiveLoadScore(BaseModel):
    world_id: str
    dimensions: list[CLIDimension]
    composite_score: int = Field(..., ge=0, le=100)
    zone: CLIZone
    recommendation: str


# --- Forecasting ---

class ForecastData(BaseModel):
    historical: list[float]
    point_forecast: list[float]
    p10: list[float]
    p50: list[float]
    p90: list[float]
    mean: list[float]
    dates_historical: list[str]
    dates_forecast: list[str]
    total_revenue: float
    best_case_total: float
    worst_case_total: float
    peak_daily: float
    risk_score: float
    source: str


class StressTestResult(BaseModel):
    label: str
    revenue_delta: float
    risk_delta: float
    summary: str


# --- Stage 4: Synthesis ---

class SynthesisReport(BaseModel):
    recommended_path: str
    confidence: str
    executive_summary: str
    detailed_reasoning: str
    key_risks: list[str]
    next_steps: list[str]


# --- Full Simulation Result ---

class WorldResult(BaseModel):
    config: WorldConfig
    analysis: WorldAnalysis
    cli_score: CognitiveLoadScore
    forecast: ForecastData
    stress_tests: list[StressTestResult]

class SimulationResult(BaseModel):
    query: str
    language: Language
    mode: SimulationMode
    worlds: list[WorldResult]
    synthesis: SynthesisReport


# --- Chat Session Types ---

class ChatMessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class ChatMessage(BaseModel):
    id: str
    role: ChatMessageRole
    content: str
    timestamp: str


class VariableSource(str, Enum):
    USER = "user"
    SALES_PARSE = "sales_parse"
    EXA = "exa"
    AGENT_INFERENCE = "agent_inference"
    SAMPLE_DATA = "sample_data"


class ObservedVariable(BaseModel):
    id: str
    name: str
    value: str
    confidence: int = Field(..., ge=0, le=100)
    source_type: VariableSource
    last_updated_agent: str
    citation_urls: list[str] = Field(default_factory=list)
    note: str | None = None


class Citation(BaseModel):
    id: str
    title: str
    url: str
    source: str
    snippet: str
    freshness: str | None = None
    published_at: str | None = None


class AgentTraceStatus(str, Enum):
    RUNNING = "running"
    COMPLETE = "complete"
    WARNING = "warning"


class AgentTraceStep(BaseModel):
    id: str
    agent_name: str
    status: AgentTraceStatus
    summary: str
    model: str | None = None
    detail: str | None = None
    timestamp: str
    citations: list[str] = Field(default_factory=list)


class ForecastQuality(BaseModel):
    method: Literal["backtest", "estimate"]
    confidence_label: str
    estimated_confidence: int | None = Field(default=None, ge=0, le=100)
    mae: float | None = None
    mape: float | None = None
    sample_size: int | None = None
    holdout_size: int | None = None
    note: str


class SampleDataset(BaseModel):
    id: str
    label: str
    description: str
    source_label: str
    source_url: str
    frequency: str
    metric: str
    rows: int


class ChatSessionResult(BaseModel):
    conversation_id: str
    query: str
    language: Language
    mode: ChatMode
    messages: list[ChatMessage]
    observed_variables: list[ObservedVariable]
    citations: list[Citation]
    agent_trace: list[AgentTraceStep]
    worlds: list[WorldResult]
    synthesis: SynthesisReport | None
    forecast_quality: ForecastQuality
    sales_input_source: str
    decomposition: DecompositionResult | None = None


# --- SSE Event Types ---

class SSEStage(str, Enum):
    DECOMPOSING = "decomposing"
    ANALYZING_WORLDS = "analyzing_worlds"
    SCORING = "scoring"
    SYNTHESIZING = "synthesizing"
    DONE = "done"
    ERROR = "error"


class ChatSSEStage(str, Enum):
    MESSAGE_PARTIAL = "message_partial"
    SALES_PARSED = "sales_parsed"
    SAMPLE_LOADED = "sample_loaded"
    VARIABLES_UPDATED = "variables_updated"
    RESEARCH_READY = "research_ready"
    AGENT_STEP = "agent_step"
    WORLD_PARTIAL = "world_partial"
    FORECAST_PARTIAL = "forecast_partial"
    CLI_PARTIAL = "cli_partial"
    DONE = "done"
    ERROR = "error"
