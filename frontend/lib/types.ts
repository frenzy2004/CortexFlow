export type AgentName = "bull_agent" | "bear_agent" | "synthesizer";

export type StepType =
  | "thinking"
  | "tool_call"
  | "tool_result"
  | "browser_action"
  | "conclusion";

export interface AgentStep {
  id: string;
  type: StepType;
  content: string;
  progress: number;
  screenshot?: string; // base64 PNG thumbnail
  toolName?: string;
  toolArgs?: Record<string, unknown>;
  url?: string;
}

export interface AgentState {
  steps: AgentStep[];
  status: "idle" | "running" | "complete" | "error";
  conclusion?: string;
  error?: string;
}

export type AgentsState = Record<AgentName, AgentState>;

export interface ForecastResult {
  probability: number; // 0–100
  confidence: number;  // 0–100
  verdict: string;     // e.g. "Likely YES"
  summary: string;
  bullPoints: string[];
  bearPoints: string[];
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  agents?: AgentsState;
  forecast?: ForecastResult;
  isStreaming?: boolean;
}

// SSE event payload from backend
export interface SSEPayload {
  step: StepType;
  content: string;
  progress: number;
  screenshot?: string;
  tool_name?: string;
  tool_args?: Record<string, unknown>;
  url?: string;
  // For agent_complete events
  agent?: AgentName;
  // For synthesizer conclusion
  probability?: number;
  confidence?: number;
  verdict?: string;
  bull_points?: string[];
  bear_points?: string[];
}
