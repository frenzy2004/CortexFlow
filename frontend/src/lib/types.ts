export type Language = "en" | "ms" | "id" | "th" | "vi" | "zh";
export type SimulationMode = "live" | "demo";
export type ChatMode = "live" | "benchmark";
export type WorldDisplayMode = SimulationMode | ChatMode;

export interface SimulationRequest {
  query: string;
  language: Language;
  mode: SimulationMode;
}

export interface ChatRequest {
  conversation_id?: string;
  message: string;
  language: Language;
  mode: ChatMode;
  sales_data_text?: string;
  sample_dataset_id?: string;
}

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

export type ForecastSource = "timesfm_live" | "fallback_json" | "statistical_fallback";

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
  source: ForecastSource;
}

export interface StressTestResult {
  label: string;
  revenue_delta: number;
  risk_delta: number;
  summary: string;
}

export interface SynthesisReport {
  recommended_path: string;
  confidence: string;
  executive_summary: string;
  detailed_reasoning: string;
  key_risks: string[];
  next_steps: string[];
}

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

export type VariableSource = "user" | "sales_parse" | "exa" | "agent_inference" | "sample_data";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
}

export interface ObservedVariable {
  id: string;
  name: string;
  value: string;
  confidence: number;
  source_type: VariableSource;
  last_updated_agent: string;
  citation_urls: string[];
  note?: string | null;
}

export interface Citation {
  id: string;
  title: string;
  url: string;
  source: string;
  snippet: string;
  freshness?: string | null;
  published_at?: string | null;
}

export interface AgentTraceStep {
  id: string;
  agent_name: string;
  status: "running" | "complete" | "warning";
  summary: string;
  model?: string | null;
  detail?: string | null;
  timestamp: string;
  citations: string[];
}

export interface ForecastQuality {
  method: "backtest" | "estimate";
  confidence_label: string;
  estimated_confidence?: number | null;
  mae?: number | null;
  mape?: number | null;
  sample_size?: number | null;
  holdout_size?: number | null;
  note: string;
}

export interface SampleDataset {
  id: string;
  label: string;
  description: string;
  source_label: string;
  source_url: string;
  frequency: string;
  metric: string;
  rows: number;
}

export interface ChatSessionResult {
  conversation_id: string;
  query: string;
  language: Language;
  mode: ChatMode;
  messages: ChatMessage[];
  observed_variables: ObservedVariable[];
  citations: Citation[];
  agent_trace: AgentTraceStep[];
  worlds: WorldResult[];
  synthesis: SynthesisReport | null;
  forecast_quality: ForecastQuality;
  sales_input_source: string;
  decomposition?: DecompositionResult | null;
}

export type SimulationSSEStage =
  | "decomposing"
  | "analyzing_worlds"
  | "scoring"
  | "synthesizing"
  | "done"
  | "error";

export interface SimulationSSEEvent {
  stage: SimulationSSEStage;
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
    mode?: SimulationMode;
  } & Partial<SimulationResult>;
  message?: string;
}

export type SSEStage = SimulationSSEStage;
export type SSEEvent = SimulationSSEEvent;

export type ChatSSEStage =
  | "message_partial"
  | "sales_parsed"
  | "sample_loaded"
  | "variables_updated"
  | "research_ready"
  | "agent_step"
  | "world_partial"
  | "forecast_partial"
  | "cli_partial"
  | "done"
  | "error";

export interface ChatSSEEvent {
  stage: ChatSSEStage;
  data?: {
    conversation_id?: string;
    mode?: ChatMode;
    messages?: ChatMessage[];
    observed_variables?: ObservedVariable[];
    citations?: Citation[];
    agent_step?: AgentTraceStep;
    decomposition?: DecompositionResult;
    world_partial?: {
      index: number;
      analysis: WorldAnalysis;
    };
    forecast_partial?: {
      index: number;
      forecast: ForecastData;
    };
    cli_partial?: {
      index: number;
      score: CognitiveLoadScore;
      stress_tests?: StressTestResult[];
    };
    sales_data?: {
      rows: number;
      metric: string;
      granularity: string;
      latest_value: number;
      average_value: number;
    };
    sample_dataset?: SampleDataset;
    sales_input_source?: string;
  } & Partial<ChatSessionResult>;
  message?: string;
}

export interface SimulationState {
  status: "idle" | "running" | "done" | "error";
  currentStage: SimulationSSEStage | null;
  mode: SimulationMode;
  decomposition: DecompositionResult | null;
  worlds: WorldResult[];
  synthesis: SynthesisReport | null;
  error: string | null;
  lastMessage: string | null;
}

export interface ChatState {
  status: "idle" | "running" | "done" | "error";
  conversationId: string | null;
  mode: ChatMode;
  currentStage: ChatSSEStage | null;
  messages: ChatMessage[];
  decomposition: DecompositionResult | null;
  worlds: WorldResult[];
  synthesis: SynthesisReport | null;
  observedVariables: ObservedVariable[];
  citations: Citation[];
  agentTrace: AgentTraceStep[];
  forecastQuality: ForecastQuality | null;
  salesInputSource: string | null;
  sampleDatasets: SampleDataset[];
  activeSampleDatasetId: string | null;
  error: string | null;
  lastMessage: string | null;
}
