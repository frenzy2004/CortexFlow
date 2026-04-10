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
    if (hasRun.current || !message.content) return;
    hasRun.current = true;
    runForecast(message.content).finally(() => {
      onCompleteRef.current?.();
    });
  }, [message.content, runForecast]);

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-4xl space-y-3">
        {/* Agent header */}
        <div className="flex items-center gap-2.5 text-[10px] text-neutral-600 font-mono-brand tracking-wide">
          <div className="flex items-end gap-[2px]">
            <div className="w-[2px] h-3 bg-amber-700 rounded-sm" />
            <div className="w-[2px] h-4 bg-amber-700 rounded-sm" />
            <div className="w-[2px] h-2 bg-amber-700/50 rounded-sm" />
          </div>
          <span className="uppercase tracking-[0.15em]">CortexFlow · Multi-agent</span>
          {isStreaming && (
            <span className="flex items-center gap-1.5 text-amber-700">
              <span className="inline-block w-1 h-1 rounded-full bg-amber-600 animate-pulse" />
              live
            </span>
          )}
        </div>

        {/* Question being analyzed */}
        <p className="font-serif text-sm text-neutral-500 italic pl-1">
          &ldquo;{message.content}&rdquo;
        </p>

        {/* Global error */}
        {error && (
          <div className="border-l-2 border-rose-800 bg-rose-950/10 px-3 py-2 text-xs text-rose-500 font-mono-brand">
            error: {error}
          </div>
        )}

        {/* Bull and Bear panels side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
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
          <div className="text-[10px] font-mono-brand text-neutral-700 py-4 animate-thinking">
            initializing agents…
          </div>
        )}
      </div>
    </div>
  );
}
