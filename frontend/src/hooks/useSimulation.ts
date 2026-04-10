"use client";

import { useState, useCallback, useRef } from "react";
import type {
  SimulationState,
  SSEStage,
  SimulationResult,
  Language,
  DecompositionResult,
  WorldResult,
  SynthesisReport,
  CognitiveLoadScore,
  WorldAnalysis,
} from "../lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const INITIAL_STATE: SimulationState = {
  status: "idle",
  currentStage: null,
  decomposition: null,
  worlds: [],
  synthesis: null,
  error: null,
};

export function useSimulation() {
  const [state, setState] = useState<SimulationState>(INITIAL_STATE);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setState(INITIAL_STATE);
  }, []);

  const simulate = useCallback(async (query: string, language: Language) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      ...INITIAL_STATE,
      status: "running",
      currentStage: "decomposing",
    });

    try {
      const response = await fetch(`${API_URL}/api/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, language }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;

          try {
            const event = JSON.parse(raw);
            const stage = event.stage as SSEStage;

            setState((prev) => {
              const next = { ...prev, currentStage: stage };

              if (stage === "decomposing" && event.data?.decomposition) {
                next.decomposition = event.data.decomposition as DecompositionResult;
              }

              if (stage === "analyzing_worlds" && event.data?.analyses) {
                const analyses = event.data.analyses as WorldAnalysis[];
                next.worlds = analyses.map((a: WorldAnalysis, i: number) => ({
                  config: prev.decomposition?.worlds[i] || {
                    world_id: a.world_id,
                    world_name: a.world_name,
                    description: "",
                    key_variables: {},
                    growth_scenario: "baseline",
                  },
                  analysis: a,
                  cli_score: {
                    world_id: a.world_id,
                    dimensions: [],
                    composite_score: 0,
                    zone: "green" as const,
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
                  },
                }));
              }

              if (stage === "scoring" && event.data?.cli_scores) {
                const scores = event.data.cli_scores as CognitiveLoadScore[];
                next.worlds = prev.worlds.map((w: WorldResult, i: number) => ({
                  ...w,
                  cli_score: scores[i] || w.cli_score,
                }));
              }

              if (stage === "done" && event.data) {
                const final = event.data as SimulationResult;
                next.status = "done";
                next.worlds = final.worlds;
                next.synthesis = final.synthesis;
              }

              if (stage === "error") {
                next.status = "error";
                next.error = event.message || "An unknown error occurred.";
              }

              return next;
            });
          } catch {
            // skip malformed SSE lines
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setState((prev) => ({
        ...prev,
        status: "error",
        error: err instanceof Error ? err.message : "Connection failed.",
      }));
    }
  }, []);

  return { state, simulate, reset };
}
