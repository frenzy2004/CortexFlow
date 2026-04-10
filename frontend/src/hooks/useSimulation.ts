"use client";

import { useState, useCallback, useRef } from "react";
import type {
  CognitiveLoadScore,
  DecompositionResult,
  Language,
  SimulationMode,
  SimulationResult,
  SimulationState,
  SimulationSSEEvent,
  SimulationSSEStage,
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
      zone: "green",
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

function createInitialState(mode: SimulationMode = "demo"): SimulationState {
  return {
    status: "idle",
    currentStage: null,
    mode,
    decomposition: null,
    worlds: [],
    synthesis: null,
    error: null,
    lastMessage: null,
  };
}

function mergeWorldAnalysis(world: WorldResult, analysis: WorldAnalysis): WorldResult {
  return {
    ...world,
    analysis,
    config: world.config.world_id ? world.config : {
      world_id: analysis.world_id,
      world_name: analysis.world_name,
      description: "",
      key_variables: {},
      growth_scenario: "baseline",
    },
  };
}

function mergeCliScore(world: WorldResult, cliScore: CognitiveLoadScore): WorldResult {
  return {
    ...world,
    cli_score: cliScore,
  };
}

function mergeForecast(world: WorldResult, forecast: WorldResult["forecast"]): WorldResult {
  return {
    ...world,
    forecast,
  };
}

export function useSimulation() {
  const [state, setState] = useState<SimulationState>(createInitialState());
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setState(createInitialState());
  }, []);

  const simulate = useCallback(async (query: string, language: Language, mode: SimulationMode) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      ...createInitialState(mode),
      status: "running",
      currentStage: "decomposing",
      lastMessage: mode === "demo" ? "Loading the batik benchmark replay..." : "Starting live analysis...",
    });

    try {
      const response = await fetch(`${API_URL}/api/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, language, mode }),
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
            const event = JSON.parse(raw) as SimulationSSEEvent;
            const stage = event.stage as SimulationSSEStage;

            setState((prev) => {
              const next: SimulationState = {
                ...prev,
                currentStage: stage,
                lastMessage: event.message || prev.lastMessage,
              };

              if (event.data?.mode) {
                next.mode = event.data.mode;
              }

              if (stage === "decomposing" && event.data?.decomposition) {
                const decomposition = event.data.decomposition as DecompositionResult;
                next.decomposition = decomposition;
                next.worlds = decomposition.worlds.map((config) => createEmptyWorld(config));
              }

              if (event.data?.world_partial) {
                const { index, analysis } = event.data.world_partial;
                next.worlds = prev.worlds.map((world, worldIndex) =>
                  worldIndex === index ? mergeWorldAnalysis(world, analysis) : world
                );
              }

              if (event.data?.forecast_partial) {
                const { index, forecast } = event.data.forecast_partial;
                next.worlds = prev.worlds.map((world, worldIndex) =>
                  worldIndex === index ? mergeForecast(world, forecast) : world
                );
              }

              if (stage === "analyzing_worlds" && event.data?.analyses) {
                const analyses = event.data.analyses as WorldAnalysis[];
                next.worlds = analyses.map((analysis, index) =>
                  mergeWorldAnalysis(prev.worlds[index] || createEmptyWorld(prev.decomposition?.worlds[index]), analysis)
                );
              }

              if (event.data?.cli_partial) {
                const { index, score, stress_tests } = event.data.cli_partial;
                next.worlds = prev.worlds.map((world, worldIndex) =>
                  worldIndex === index
                    ? {
                        ...mergeCliScore(world, score),
                        stress_tests: stress_tests || world.stress_tests,
                      }
                    : world
                );
              }

              if (stage === "scoring" && event.data?.cli_scores) {
                const scores = event.data.cli_scores as CognitiveLoadScore[];
                next.worlds = prev.worlds.map((world, index) =>
                  mergeCliScore(world, scores[index] || world.cli_score)
                );
              }

              if (stage === "done" && event.data) {
                const final = event.data as SimulationResult;
                next.status = "done";
                next.mode = final.mode;
                next.worlds = final.worlds;
                next.synthesis = final.synthesis as SynthesisReport;
                next.error = null;
              }

              if (stage === "error") {
                next.status = "error";
                next.error = event.message || "An unknown error occurred.";
              }

              return next;
            });
          } catch {
            // Skip malformed SSE lines.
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
  }, []);

  return { state, simulate, reset };
}
