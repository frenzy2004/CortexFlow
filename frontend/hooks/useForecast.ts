"use client";

import { useState, useCallback, useRef } from "react";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import type { AgentName, AgentState, AgentsState, ForecastResult, SSEPayload } from "@/lib/types";

const INITIAL_AGENT_STATE: AgentState = {
  steps: [],
  status: "idle",
};

const INITIAL_AGENTS: AgentsState = {
  bull_agent: { ...INITIAL_AGENT_STATE },
  bear_agent: { ...INITIAL_AGENT_STATE },
  synthesizer: { ...INITIAL_AGENT_STATE },
};

export function useForecast() {
  const [agents, setAgents] = useState<AgentsState>(INITIAL_AGENTS);
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stepIdCounter = useRef(0);

  const nextId = () => `step-${++stepIdCounter.current}`;

  const runForecast = useCallback(async (question: string) => {
    // Reset state
    setAgents(INITIAL_AGENTS);
    setForecast(null);
    setError(null);
    setIsStreaming(true);

    // Mark research agents as running immediately
    setAgents((prev) => ({
      ...prev,
      bull_agent: { ...prev.bull_agent, status: "running" },
      bear_agent: { ...prev.bear_agent, status: "running" },
    }));

    const ctrl = new AbortController();

    try {
      await fetchEventSource("/api/forecast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: ctrl.signal,

        onmessage(ev) {
          const eventName = ev.event as AgentName | "agent_complete" | "error" | "done";
          let payload: SSEPayload;
          try {
            payload = JSON.parse(ev.data);
          } catch {
            return;
          }

          switch (eventName) {
            case "bull_agent":
            case "bear_agent":
            case "synthesizer": {
              const agentKey = eventName as AgentName;

              if (agentKey === "synthesizer") {
                setAgents((prev) => ({
                  ...prev,
                  synthesizer: { ...prev.synthesizer, status: "running" },
                }));
              }

              setAgents((prev) => ({
                ...prev,
                [agentKey]: {
                  ...prev[agentKey],
                  status: "running",
                  steps: [
                    ...prev[agentKey].steps,
                    {
                      id: nextId(),
                      type: payload.step,
                      content: payload.content,
                      progress: payload.progress ?? 0,
                      screenshot: payload.screenshot,
                      toolName: payload.tool_name,
                      toolArgs: payload.tool_args,
                      url: payload.url,
                    },
                  ],
                },
              }));

              // If this is a synthesizer conclusion with parsed fields, store forecast
              if (agentKey === "synthesizer" && payload.step === "conclusion" && payload.verdict) {
                setForecast({
                  probability: payload.probability ?? 50,
                  confidence: payload.confidence ?? 50,
                  verdict: payload.verdict,
                  summary: payload.content,
                  bullPoints: payload.bull_points ?? [],
                  bearPoints: payload.bear_points ?? [],
                });
              }
              break;
            }

            case "agent_complete": {
              const completedAgent = payload.agent as AgentName;
              setAgents((prev) => ({
                ...prev,
                [completedAgent]: { ...prev[completedAgent], status: "complete" },
              }));
              break;
            }

            case "error": {
              const errAgent = payload.agent;
              if (errAgent) {
                setAgents((prev) => ({
                  ...prev,
                  [errAgent]: {
                    ...prev[errAgent as AgentName],
                    status: "error",
                    error: payload.content,
                  },
                }));
              } else {
                setError(payload.content || "Unknown error");
              }
              break;
            }

            case "done": {
              setAgents((prev) => ({
                ...prev,
                synthesizer: { ...prev.synthesizer, status: "complete" },
              }));
              setIsStreaming(false);
              ctrl.abort();
              break;
            }
          }
        },

        onerror(err) {
          setError(err?.message ?? "Connection error");
          setIsStreaming(false);
          // Throw to stop fetch-event-source from retrying
          throw err;
        },

        onclose() {
          setIsStreaming(false);
        },
      });
    } catch {
      setIsStreaming(false);
    }
  }, []);

  return { agents, forecast, isStreaming, error, runForecast };
}
