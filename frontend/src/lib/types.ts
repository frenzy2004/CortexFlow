export type Language = "en" | "ms" | "id" | "th" | "vi" | "zh";
export type SimulationMode = "live" | "demo";

export interface SimulationRequest {
  query: string;
  language: Language;
  mode: SimulationMode;
}

// --- Stage 1: Decomposition ---

export interface WorldConfig {
  world_id: string;
  world_name: string;
  description: string;
  key_variables: Record<string, string>;
  growth_scenario: string;
}

export interface DecompositionResult {
  original_query: string;
  market: string;
  budget: string;
  timeline: string;
  product_type: string;
  risk_tolerance: string;
  worlds: WorldConfig[];
}

// --- Stage 2: World Analysis ---

export interface Perspective {
  role: string;
  title: string;
  content: string;
}

export interface WorldAnalysis {
  world_id: string;
  world_name: string;
  summary: string;
  market_perspective: Perspective;
  risk_perspective: Perspective;
  finance_perspective: Perspective;
  customer_perspective: Perspective;
  action_steps: string[];
  debate_takeaway: string;
}

// --- Stage 3: Cognitive Load ---

export interface CLIDimension {
  name: string;
  score: number;
  reasoning: string;
}

export type CLIZone = "green" | "yellow" | "red";

export interface CognitiveLoadScore {
  world_id: string;
  dimensions: CLIDimension[];
  composite_score: number;
  zone: CLIZone;
  recommendation: string;
}

// --- Forecasting ---

export interface ForecastData {
  historical: number[];
  point_forecast: number[];
  p10: number[];
  p50: number[];
  p90: number[];
  mean: number[];
  dates_historical: string[];
  dates_forecast: string[];
  total_revenue: number;
  best_case_total: number;
  worst_case_total: number;
  peak_daily: number;
  risk_score: number;
  source: "timesfm_live" | "fallback_json" | "statistical_fallback";
}

export interface StressTestResult {
  label: string;
  revenue_delta: number;
  risk_delta: number;
  summary: string;
}

// --- Stage 4: Synthesis ---

export interface SynthesisReport {
  recommended_path: string;
  confidence: string;
  executive_summary: string;
  detailed_reasoning: string;
  key_risks: string[];
  next_steps: string[];
}

// --- Full Simulation Result ---

export interface WorldResult {
  config: WorldConfig;
  analysis: WorldAnalysis;
  cli_score: CognitiveLoadScore;
  forecast: ForecastData;
  stress_tests: StressTestResult[];
}

export interface SimulationResult {
  query: string;
  language: Language;
  mode: SimulationMode;
  worlds: WorldResult[];
  synthesis: SynthesisReport;
}

// --- SSE Events ---

export type SSEStage =
  | "decomposing"
  | "analyzing_worlds"
  | "scoring"
  | "synthesizing"
  | "done"
  | "error";

export interface SSEEvent {
  stage: SSEStage;
  data?: {
    decomposition?: DecompositionResult;
    analyses?: WorldAnalysis[];
    cli_scores?: CognitiveLoadScore[];
    forecast_partial?: {
      index: number;
      forecast: ForecastData;
    };
    world_partial?: {
      index: number;
      analysis: WorldAnalysis;
    };
    cli_partial?: {
      index: number;
      score: CognitiveLoadScore;
      stress_tests?: StressTestResult[];
    };
  } & Partial<SimulationResult>;
  message?: string;
}

// --- UI State ---

export interface SimulationState {
  status: "idle" | "running" | "done" | "error";
  currentStage: SSEStage | null;
  mode: SimulationMode;
  decomposition: DecompositionResult | null;
  worlds: WorldResult[];
  synthesis: SynthesisReport | null;
  error: string | null;
  lastMessage: string | null;
}
