"use client";

import type { AgentTraceStep } from "../../lib/types";

interface Props {
  steps: AgentTraceStep[];
}

function statusTone(status: AgentTraceStep["status"]): string {
  if (status === "warning") {
    return "border-amber-300/25 bg-amber-300/10 text-amber-100";
  }
  if (status === "running") {
    return "border-sky-300/25 bg-sky-300/10 text-sky-100";
  }
  return "border-teal-300/25 bg-teal-300/10 text-teal-100";
}

export default function AgentTracePanel({ steps }: Props) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/80 p-5 shadow-[0_18px_60px_rgba(4,12,24,0.28)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Agent Trace</div>
          <h3 className="mt-2 text-lg font-semibold text-white">Multi-agent orchestration</h3>
        </div>
        <div className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-xs text-slate-300">
          {steps.length} steps
        </div>
      </div>

      {steps.length ? (
        <div className="mt-4 space-y-3">
          {steps.map((step) => (
            <div key={step.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-white">{step.agent_name}</div>
                  <p className="mt-1 text-sm leading-6 text-slate-300">{step.summary}</p>
                </div>
                <span className={`rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.16em] ${statusTone(step.status)}`}>
                  {step.status}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                {step.model && <span>{step.model}</span>}
                {step.detail && <span>{step.detail}</span>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-white/3 p-4 text-sm text-slate-500">
          Coordinator, sales, research, strategy, world, and synthesis steps will stream here.
        </div>
      )}
    </section>
  );
}
