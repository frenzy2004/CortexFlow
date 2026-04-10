"use client";

import type { ForecastSource, WorldDisplayMode, WorldResult } from "../lib/types";
import CLIBadge from "./CLIBadge";
import CLIDimensionList from "./CLIDimensionList";
import ForecastChart from "./ForecastChart";
import Perspectives from "./Perspectives";
import StressTests from "./StressTests";

const WORLD_COLORS: Record<number, { border: string; surface: string; chart: string; label: string }> = {
  0: {
    border: "border-amber-300/25",
    surface: "from-amber-300/10 via-orange-300/4 to-transparent",
    chart: "#f59e0b",
    label: "Path A",
  },
  1: {
    border: "border-teal-300/25",
    surface: "from-teal-300/10 via-cyan-300/4 to-transparent",
    chart: "#14b8a6",
    label: "Path B",
  },
  2: {
    border: "border-sky-300/25",
    surface: "from-sky-300/10 via-indigo-300/4 to-transparent",
    chart: "#38bdf8",
    label: "Path C",
  },
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    maximumFractionDigits: 0,
  }).format(value);
}

function sourceLabel(mode: WorldDisplayMode, source: ForecastSource): string {
  if (source === "timesfm_live") {
    return mode === "live" ? "Live model forecast" : "Benchmark model forecast";
  }

  if (source === "statistical_fallback") {
    return mode === "live" ? "Live market estimate" : "Estimated benchmark forecast";
  }

  return mode === "live" ? "Live market baseline" : "Benchmark scenario forecast";
}

interface Props {
  world: WorldResult;
  index: number;
  mode: WorldDisplayMode;
}

export default function WorldCard({ world, index, mode }: Props) {
  const colors = WORLD_COLORS[index] || WORLD_COLORS[0];
  const title = world.config.world_name || world.analysis.world_name || `World ${index + 1}`;
  const summary = world.analysis.summary || world.config.description || "Building this world...";
  const perspectives = [
    world.analysis.market_perspective,
    world.analysis.risk_perspective,
    world.analysis.finance_perspective,
    world.analysis.customer_perspective,
  ].filter((perspective) => perspective.content);

  const hasForecast = world.forecast.point_forecast.length > 0;
  const forecastSpread = world.forecast.best_case_total - world.forecast.worst_case_total;

  return (
    <article
      className={`overflow-hidden rounded-[28px] border ${colors.border} bg-slate-950/80 shadow-[0_18px_60px_rgba(4,12,24,0.28)] animate-fade-in-up`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className={`bg-gradient-to-br ${colors.surface} px-5 py-5`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.24em] text-slate-500">{colors.label}</div>
            <h3 className="mt-2 text-2xl font-semibold text-white">{title}</h3>
          </div>
          <div className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-xs text-slate-300">
            {world.config.growth_scenario || "baseline"}
          </div>
        </div>

        <p className="mt-4 text-sm leading-7 text-slate-300">{summary}</p>

        <div className="mt-4 rounded-2xl border border-white/8 bg-slate-950/65 p-4">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Debate Takeaway</div>
          <p className="mt-2 text-sm leading-6 text-white">
            {world.analysis.debate_takeaway || "ForkCast is still assembling this world."}
          </p>
        </div>
      </div>

      <div className="space-y-5 px-5 py-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <MetricCard label="90-day revenue" value={hasForecast ? formatCurrency(world.forecast.total_revenue) : "Pending"} />
          <MetricCard label="Worst case" value={hasForecast ? formatCurrency(world.forecast.worst_case_total) : "Pending"} />
          <MetricCard label="Upside spread" value={hasForecast ? formatCurrency(forecastSpread) : "Pending"} />
          <MetricCard label="Forecast source" value={hasForecast ? sourceLabel(mode, world.forecast.source) : "Loading"} />
        </div>

        <div className="rounded-[24px] border border-white/8 bg-white/4 p-3">
          <ForecastChart forecast={world.forecast} color={colors.chart} />
        </div>

        <CLIBadge score={world.cli_score.composite_score} zone={world.cli_score.zone} />
        <CLIDimensionList dimensions={world.cli_score.dimensions} />
        <StressTests tests={world.stress_tests} />

        {perspectives.length > 0 && (
          <section className="space-y-3">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Perspectives</div>
            <Perspectives perspectives={perspectives} />
          </section>
        )}

        <section className="rounded-2xl border border-white/8 bg-white/4 p-4">
          <div className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Action Steps</div>
          {world.analysis.action_steps.length > 0 ? (
            <ol className="mt-3 space-y-2">
              {world.analysis.action_steps.map((step, stepIndex) => (
                <li key={step} className="flex gap-3 text-sm leading-6 text-slate-300">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-slate-950/80 text-xs text-slate-400">
                    {stepIndex + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Action steps will appear after analysis completes.</p>
          )}
        </section>
      </div>
    </article>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</div>
      <div className="mt-2 text-lg font-semibold text-white">{value}</div>
    </div>
  );
}
