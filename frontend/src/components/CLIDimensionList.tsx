"use client";

import type { CLIDimension } from "../lib/types";

interface Props {
  dimensions: CLIDimension[];
}

export default function CLIDimensionList({ dimensions }: Props) {
  if (!dimensions.length) {
    return (
      <div className="rounded-2xl border border-white/8 bg-white/4 px-4 py-4 text-sm text-slate-500">
        Cognitive load scores are still coming in.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">CLI Breakdown</div>
        <div className="text-xs text-slate-500">8 dimensions</div>
      </div>

      <div className="space-y-3">
        {dimensions.map((dimension) => {
          const width = `${dimension.score * 10}%`;
          return (
            <div key={dimension.name} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-300">{dimension.name}</span>
                <span className="font-medium text-white">{dimension.score}/10</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-400 via-amber-300 to-orange-400"
                  style={{ width }}
                />
              </div>
              <p className="text-[11px] leading-5 text-slate-500">{dimension.reasoning}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
