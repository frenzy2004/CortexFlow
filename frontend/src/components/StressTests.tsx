"use client";

import type { StressTestResult } from "../lib/types";

interface Props {
  tests: StressTestResult[];
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function StressTests({ tests }: Props) {
  if (!tests.length) {
    return (
      <div className="rounded-2xl border border-white/8 bg-white/4 px-4 py-4 text-sm text-slate-500">
        Stress tests appear after the final recommendation lands.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Stress Tests</div>
        <div className="text-xs text-slate-500">3 scenario shocks</div>
      </div>

      <div className="space-y-3">
        {tests.map((test) => (
          <div key={test.label} className="rounded-2xl border border-white/8 bg-slate-950/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-medium text-white">{test.label}</div>
              <div className="text-sm text-amber-200">{formatCurrency(test.revenue_delta)}</div>
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Risk +{test.risk_delta.toFixed(3)}
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">{test.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
