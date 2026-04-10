"use client";

import type { SSEStage } from "../lib/types";

const STAGES: { id: SSEStage; label: string }[] = [
  { id: "decomposing", label: "Decompose" },
  { id: "analyzing_worlds", label: "Debate" },
  { id: "scoring", label: "Forecast + Score" },
  { id: "synthesizing", label: "Recommend" },
  { id: "done", label: "Ready" },
];

function stageIndex(stage: SSEStage | null): number {
  if (!stage) {
    return -1;
  }
  return STAGES.findIndex((entry) => entry.id === stage);
}

interface Props {
  currentStage: SSEStage | null;
  status: "idle" | "running" | "done" | "error";
}

export default function PipelineProgress({ currentStage, status }: Props) {
  const activeIndex = stageIndex(currentStage);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {STAGES.map((stage, index) => {
        const isDone = status === "done" || index < activeIndex;
        const isActive = status === "running" && index === activeIndex;

        return (
          <div key={stage.id} className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/4 px-3 py-2">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition ${
                  isDone
                    ? "bg-teal-300 text-slate-950"
                    : isActive
                    ? "bg-amber-300 text-slate-950 animate-pulse-slow"
                    : "bg-slate-900 text-slate-500"
                }`}
              >
                {isDone ? "OK" : index + 1}
              </div>
              <span className={`text-xs uppercase tracking-[0.18em] ${isActive || isDone ? "text-white" : "text-slate-500"}`}>
                {stage.label}
              </span>
            </div>

            {index < STAGES.length - 1 && (
              <div className={`h-px w-6 ${index < activeIndex || status === "done" ? "bg-teal-300/60" : "bg-white/10"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
