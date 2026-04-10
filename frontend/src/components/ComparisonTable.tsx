"use client";

import type { SynthesisReport, WorldResult } from "../lib/types";

interface Props {
  worlds: WorldResult[];
  synthesis: SynthesisReport | null;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 0,
  }).format(value);
}

function isRecommended(world: WorldResult, synthesis: SynthesisReport | null): boolean {
  const recommendedPath = synthesis?.recommended_path?.toLowerCase() || "";
  const worldName = (world.config.world_name || world.analysis.world_name).toLowerCase();
  return Boolean(recommendedPath && (recommendedPath.includes(worldName) || worldName.includes(recommendedPath)));
}

function averageStressHit(world: WorldResult): number {
  if (!world.stress_tests.length) {
    return 0;
  }

  return (
    world.stress_tests.reduce((total, test) => total + Math.abs(test.revenue_delta), 0) / world.stress_tests.length
  );
}

export default function ComparisonTable({ worlds, synthesis }: Props) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-white/10 bg-slate-950/80">
      <div className="border-b border-white/8 px-5 py-4">
        <h3 className="text-lg font-semibold text-white">ForkCast Judge Table</h3>
        <p className="mt-1 text-sm text-slate-400">Fast scan of winner signal, revenue range, downside, and resilience.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-white/8 text-left text-xs uppercase tracking-[0.16em] text-slate-500">
              <th className="px-5 py-3 font-medium">Metric</th>
              {worlds.map((world) => (
                <th key={world.config.world_id} className="px-5 py-3 text-right font-medium">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 ${
                      isRecommended(world, synthesis)
                        ? "bg-amber-300/15 text-amber-100"
                        : "bg-white/6 text-slate-300"
                    }`}
                  >
                    {world.config.world_name || world.analysis.world_name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-slate-200">
            <Row
              label="Winner signal"
              values={worlds.map((world) => (isRecommended(world, synthesis) ? "Recommended" : "Watch"))}
              highlight={worlds.map((world) => isRecommended(world, synthesis))}
            />
            <Row label="90-day revenue" values={worlds.map((world) => formatCurrency(world.forecast.total_revenue))} />
            <Row
              label="Worst case"
              values={worlds.map((world) => formatCurrency(world.forecast.worst_case_total))}
            />
            <Row
              label="Upside spread"
              values={worlds.map((world) => formatCurrency(world.forecast.best_case_total - world.forecast.worst_case_total))}
            />
            <Row
              label="Risk score"
              values={worlds.map((world) => world.forecast.risk_score.toFixed(3))}
            />
            <Row
              label="Cognitive load"
              values={worlds.map((world) => `${world.cli_score.composite_score}/100 (${world.cli_score.zone})`)}
            />
            <Row
              label="Avg. stress hit"
              values={worlds.map((world) => formatCurrency(-averageStressHit(world)))}
            />
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({
  label,
  values,
  highlight,
}: {
  label: string;
  values: string[];
  highlight?: boolean[];
}) {
  return (
    <tr className="border-b border-white/6 last:border-0">
      <td className="px-5 py-3 text-xs uppercase tracking-[0.16em] text-slate-500">{label}</td>
      {values.map((value, index) => (
        <td
          key={`${label}-${index}`}
          className={`px-5 py-3 text-right text-sm ${
            highlight?.[index] ? "font-semibold text-amber-100" : "text-slate-200"
          }`}
        >
          {value}
        </td>
      ))}
    </tr>
  );
}
