"use client";

import { useEffect, useRef } from "react";
import { useForecast } from "@/hooks/useForecast";
import AgentPanel from "./AgentPanel";
import FinalForecast from "./FinalForecast";
import type { Message } from "@/lib/types";

interface ForecastResponseProps {
  message: Message;
  onComplete?: () => void;
}

export default function ForecastResponse({ message, onComplete }: ForecastResponseProps) {
  const { agents, forecast, isStreaming, error, runForecast } = useForecast();
  const hasRun = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    // Only run once per message
    if (hasRun.current || !message.content) return;
    hasRun.current = true;
    runForecast(message.content).finally(() => {
      onCompleteRef.current?.();
    });
  }, [message.content, runForecast]);

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-4xl space-y-4">
        {/* Agent header */}
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <div className="w-6 h-6 rounded-full bg-indigo-900 flex items-center justify-center text-xs">
            CF
          </div>
          <span>CortexFlow · Multi-agent analysis</span>
          {isStreaming && (
            <span className="flex items-center gap-1 text-blue-400">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              Live
            </span>
          )}
        </div>

        {/* Question being analyzed */}
        <p className="text-sm text-gray-400 italic">"{message.content}"</p>

        {/* Global error */}
        {error && (
          <div className="rounded-lg bg-red-950/30 border border-red-900 px-4 py-3 text-sm text-red-400">
            Error: {error}
          </div>
        )}

        {/* Bull and Bear panels side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <AgentPanel agentName="bull_agent" state={agents.bull_agent} />
          <AgentPanel agentName="bear_agent" state={agents.bear_agent} />
        </div>

        {/* Synthesizer panel */}
        {agents.synthesizer.status !== "idle" && (
          <AgentPanel agentName="synthesizer" state={agents.synthesizer} />
        )}

        {/* Final forecast */}
        {forecast && <FinalForecast forecast={forecast} />}

        {/* Waiting state */}
        {isStreaming && !forecast && agents.bull_agent.status === "idle" && (
          <div className="text-center py-6 text-gray-600 text-sm">
            Initializing agents…
          </div>
        )}
      </div>
    </div>
  );
}
