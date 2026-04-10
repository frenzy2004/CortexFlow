"use client";

import type { ObservedVariable } from "../../lib/types";

const SOURCE_LABELS: Record<ObservedVariable["source_type"], string> = {
  user: "User",
  sales_parse: "Sales parse",
  exa: "Exa",
  agent_inference: "Agent inference",
  sample_data: "Sample data",
};

interface Props {
  variables: ObservedVariable[];
}

export default function ObservedVariablesPanel({ variables }: Props) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/80 p-5 shadow-[0_18px_60px_rgba(4,12,24,0.28)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Variables</div>
          <h3 className="mt-2 text-lg font-semibold text-white">Observed business variables</h3>
        </div>
        <div className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-xs text-slate-300">
          {variables.length} tracked
        </div>
      </div>

      {variables.length ? (
        <div className="mt-4 space-y-3">
          {variables.map((variable) => (
            <div key={variable.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-white">{variable.name}</div>
                  <div className="mt-1 text-sm text-slate-300">{variable.value}</div>
                </div>
                <div className="rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-1 text-xs text-teal-100">
                  {variable.confidence}%
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">
                <span>{SOURCE_LABELS[variable.source_type]}</span>
                <span>{variable.last_updated_agent}</span>
              </div>

              {variable.note && <p className="mt-2 text-xs leading-5 text-slate-400">{variable.note}</p>}
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-white/3 p-4 text-sm text-slate-500">
          Variables will stream in as the coordinator parses the prompt, sales data, and fresh evidence.
        </div>
      )}
    </section>
  );
}
