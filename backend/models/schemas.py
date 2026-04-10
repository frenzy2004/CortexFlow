from __future__ import annotations
from pydantic import BaseModel, Field
from enum import Enum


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


class SimulationRequest(BaseModel):
    query: str = Field(..., min_length=10, max_length=2000)
    language: Language = Language.EN
    mode: SimulationMode = SimulationMode.LIVE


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


# --- SSE Event Types ---

class SSEStage(str, Enum):
    DECOMPOSING = "decomposing"
    ANALYZING_WORLDS = "analyzing_worlds"
    SCORING = "scoring"
    SYNTHESIZING = "synthesizing"
    DONE = "done"
    ERROR = "error"
