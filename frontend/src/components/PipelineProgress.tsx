"use client";

import type { SSEStage } from "../lib/types";

const STAGES: { id: SSEStage; label: string }[] = [
  { id: "decomposing", label: "Decompose" },
  { id: "analyzing_worlds", label: "Analyze" },
  { id: "scoring", label: "Score" },
  { id: "synthesizing", label: "Synthesize" },
  { id: "done", label: "Done" },
];

function stageIndex(stage: SSEStage | null): number {
  if (!stage) return -1;
  return STAGES.findIndex((s) => s.id === stage);
}

interface Props {
  currentStage: SSEStage | null;
  status: "idle" | "running" | "done" | "error";
}

export default function PipelineProgress({ currentStage, status }: Props) {
  const activeIdx = stageIndex(currentStage);

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2">
      {STAGES.map((stage, i) => {
        const isDone = status === "done" || i < activeIdx;
        const isActive = status === "running" && i === activeIdx;
        const isPending = i > activeIdx;

        return (
          <div key={stage.id} className="flex items-center gap-1 sm:gap-2">
            {/* Step indicator */}
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all duration-300 ${
                  isDone
                    ? "bg-violet-600 text-white"
                    : isActive
                    ? "bg-violet-600/30 text-violet-300 ring-2 ring-violet-500 animate-pulse-slow"
                    : "bg-gray-800 text-gray-500"
                }`}
              >
                {isDone ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  i + 1
                )}
              </div>
              <span
                className={`text-[10px] sm:text-xs transition-colors ${
                  isDone
                    ? "text-violet-400"
                    : isActive
                    ? "text-violet-300"
                    : "text-gray-600"
                }`}
              >
                {stage.label}
              </span>
            </div>

            {/* Connector line */}
            {i < STAGES.length - 1 && (
              <div
                className={`w-6 sm:w-10 h-0.5 transition-colors duration-300 ${
                  i < activeIdx || status === "done"
                    ? "bg-violet-600"
                    : "bg-gray-800"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
