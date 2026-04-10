"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ChatMessage,
  ChatRequest,
  ChatSSEEvent,
  ChatSSEStage,
  ChatState,
  CognitiveLoadScore,
  DecompositionResult,
  ForecastData,
  SampleDataset,
  SynthesisReport,
  WorldAnalysis,
  WorldConfig,
  WorldResult,
} from "../lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function createEmptyWorld(config?: WorldConfig): WorldResult {
  return {
    config: config || {
      world_id: "",
      world_name: "",
      description: "",
      key_variables: {},
      growth_scenario: "baseline",
    },
    analysis: {
      world_id: config?.world_id || "",
      world_name: config?.world_name || "",
      summary: "",
      market_perspective: { role: "Market Expert", title: "", content: "" },
      risk_perspective: { role: "Regulatory Advisor", title: "", content: "" },
      finance_perspective: { role: "Financial Analyst", title: "", content: "" },
      customer_perspective: { role: "Target Customer", title: "", content: "" },
      action_steps: [],
      debate_takeaway: "",
    },
    cli_score: {
      world_id: config?.world_id || "",
      dimensions: [],
      composite_score: 0,
      zone: "yellow",
      recommendation: "",
    },
    forecast: {
      historical: [],
      point_forecast: [],
      p10: [],
      p50: [],
      p90: [],
      mean: [],
      dates_historical: [],
      dates_forecast: [],
      total_revenue: 0,
      best_case_total: 0,
      worst_case_total: 0,
      peak_daily: 0,
      risk_score: 0,
      source: "fallback_json",
    },
    stress_tests: [],
  };
}

function createInitialState(sampleDatasets: SampleDataset[] = []): ChatState {
  return {
    status: "idle",
    conversationId: null,
    mode: "live",
    currentStage: null,
    messages: [],
    decomposition: null,
    worlds: [],
    synthesis: null,
    observedVariables: [],
    citations: [],
    agentTrace: [],
    forecastQuality: null,
    salesInputSource: null,
    sampleDatasets,
    activeSampleDatasetId: null,
    error: null,
    lastMessage: null,
  };
}

function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const map = new Map<string, ChatMessage>();
  [...existing, ...incoming].forEach((message) => map.set(message.id, message));
  return Array.from(map.values());
}

function mergeWorldAnalysis(world: WorldResult, analysis: WorldAnalysis): WorldResult {
  return {
    ...world,
    analysis,
    config: world.config.world_id
      ? world.config
      : {
          world_id: analysis.world_id,
          world_name: analysis.world_name,
          description: "",
          key_variables: {},
          growth_scenario: "baseline",
        },
  };
}

function mergeForecast(world: WorldResult, forecast: ForecastData): WorldResult {
  return {
    ...world,
    forecast,
  };
}

function mergeCliScore(world: WorldResult, cliScore: CognitiveLoadScore): WorldResult {
  return {
    ...world,
    cli_score: cliScore,
  };
}

export function useChatCopilot() {
  const [state, setState] = useState<ChatState>(createInitialState());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/sample-datasets`)
      .then((response) => response.json())
      .then((datasets: SampleDataset[]) => {
        if (cancelled) {
          return;
        }
        setState((prev) => ({ ...prev, sampleDatasets: datasets }));
      })
      .catch(() => {
        // Ignore sample dataset fetch failures. The chat can still run without them.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const reset = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setState((prev) => createInitialState(prev.sampleDatasets));
  };

  const sendMessage = async (request: Omit<ChatRequest, "conversation_id">) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setState((prev) => ({
      ...prev,
      status: "running",
      currentStage: "message_partial",
      mode: request.mode,
      error: null,
      lastMessage: request.mode === "benchmark" ? "Loading benchmark replay..." : "Starting live copilot run...",
      activeSampleDatasetId: request.sample_dataset_id || null,
    }));

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...request,
          conversation_id: state.conversationId || undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data:")) {
            continue;
          }

          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") {
            continue;
          }

          try {
            const event = JSON.parse(raw) as ChatSSEEvent;
            const stage = event.stage as ChatSSEStage;

            setState((prev) => {
              const next: ChatState = {
                ...prev,
                currentStage: stage,
                lastMessage: event.message || prev.lastMessage,
              };

              if (event.data?.conversation_id) {
                next.conversationId = event.data.conversation_id;
              }

              if (event.data?.messages) {
                next.messages = mergeMessages(prev.messages, event.data.messages);
              }

              if (event.data?.mode) {
                next.mode = event.data.mode;
              }

              if (event.data?.decomposition) {
                next.decomposition = event.data.decomposition as DecompositionResult;
                if (!prev.worlds.length) {
                  next.worlds = event.data.decomposition.worlds.map((config) => createEmptyWorld(config));
                }
              }

              if (event.data?.observed_variables) {
                next.observedVariables = event.data.observed_variables;
              }

              if (event.data?.citations) {
                next.citations = event.data.citations;
              }

              if (event.data?.agent_step) {
                next.agentTrace = [...prev.agentTrace, event.data.agent_step];
              }

              if (event.data?.sample_dataset) {
                next.activeSampleDatasetId = event.data.sample_dataset.id;
              }

              if (event.data?.sales_input_source) {
                next.salesInputSource = event.data.sales_input_source;
              }

              if (event.data?.world_partial) {
                const { index, analysis } = event.data.world_partial;
                const baseWorlds = prev.worlds.length
                  ? prev.worlds
                  : prev.decomposition?.worlds.map((config) => createEmptyWorld(config)) || [];
                next.worlds = baseWorlds.map((world, worldIndex) =>
                  worldIndex === index ? mergeWorldAnalysis(world, analysis) : world
                );
              }

              if (event.data?.forecast_partial) {
                const { index, forecast } = event.data.forecast_partial;
                next.worlds = (next.worlds.length ? next.worlds : prev.worlds).map((world, worldIndex) =>
                  worldIndex === index ? mergeForecast(world, forecast) : world
                );
              }

              if (event.data?.cli_partial) {
                const { index, score, stress_tests } = event.data.cli_partial;
                next.worlds = (next.worlds.length ? next.worlds : prev.worlds).map((world, worldIndex) =>
                  worldIndex === index
                    ? {
                        ...mergeCliScore(world, score),
                        stress_tests: stress_tests || world.stress_tests,
                      }
                    : world
                );
              }

              if (stage === "done" && event.data) {
                next.status = "done";
                next.mode = event.data.mode || prev.mode;
                next.messages = event.data.messages || prev.messages;
                next.decomposition = event.data.decomposition || prev.decomposition;
                next.worlds = event.data.worlds || prev.worlds;
                next.synthesis = (event.data.synthesis as SynthesisReport) || prev.synthesis;
                next.observedVariables = event.data.observed_variables || prev.observedVariables;
                next.citations = event.data.citations || prev.citations;
                next.agentTrace = event.data.agent_trace || prev.agentTrace;
                next.forecastQuality = event.data.forecast_quality || prev.forecastQuality;
                next.salesInputSource = event.data.sales_input_source || prev.salesInputSource;
                next.error = null;
              }

              if (stage === "error") {
                next.status = "error";
                next.error = event.message || "The chat session failed.";
              }

              return next;
            });
          } catch {
            // Ignore malformed SSE frames.
          }
        }
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      setState((prev) => ({
        ...prev,
        status: "error",
        error: error instanceof Error ? error.message : "Connection failed.",
      }));
    }
  };

  return { state, sendMessage, reset };
}
