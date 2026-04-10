"use client";

import type { WorldResult } from "../lib/types";

interface Props {
  worlds: WorldResult[];
}

function fmt(n: number): string {
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function ComparisonTable({ worlds }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800">
        <h3 className="font-semibold text-sm text-gray-100">
          90-Day Forecast Comparison
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500 border-b border-gray-800">
              <th className="text-left px-4 py-2 font-medium">Metric</th>
              {worlds.map((w, i) => (
                <th key={i} className="text-right px-4 py-2 font-medium">
                  {w.config.world_name || w.analysis.world_name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-gray-300">
            <Row
              label="Projected Revenue"
              values={worlds.map((w) => fmt(w.forecast.total_revenue))}
            />
            <Row
              label="Best Case (P90)"
              values={worlds.map((w) => fmt(w.forecast.best_case_total))}
            />
            <Row
              label="Worst Case (P10)"
              values={worlds.map((w) => fmt(w.forecast.worst_case_total))}
            />
            <Row
              label="Peak Daily"
              values={worlds.map((w) => fmt(w.forecast.peak_daily))}
            />
            <Row
              label="Risk Score"
              values={worlds.map((w) => w.forecast.risk_score.toFixed(2))}
            />
            <Row
              label="Cognitive Load"
              values={worlds.map(
                (w) => `${w.cli_score.composite_score}/100 (${w.cli_score.zone})`
              )}
            />
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ label, values }: { label: string; values: string[] }) {
  return (
    <tr className="border-b border-gray-800/50 last:border-0">
      <td className="px-4 py-2 text-gray-400 text-xs">{label}</td>
      {values.map((v, i) => (
        <td key={i} className="px-4 py-2 text-right text-xs font-mono">
          {v}
        </td>
      ))}
    </tr>
  );
}
