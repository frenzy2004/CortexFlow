"use client";

import type { WorldResult } from "../lib/types";
import CLIBadge from "./CLIBadge";
import ForecastChart from "./ForecastChart";
import Perspectives from "./Perspectives";

const WORLD_COLORS: Record<number, { accent: string; hex: string }> = {
  0: { accent: "border-red-500/30", hex: "#ef4444" },
  1: { accent: "border-emerald-500/30", hex: "#22c55e" },
  2: { accent: "border-violet-500/30", hex: "#8b5cf6" },
};

interface Props {
  world: WorldResult;
  index: number;
}

export default function WorldCard({ world, index }: Props) {
  const colors = WORLD_COLORS[index] || WORLD_COLORS[0];
  const perspectives = [
    world.analysis.market_perspective,
    world.analysis.risk_perspective,
    world.analysis.finance_perspective,
    world.analysis.customer_perspective,
  ].filter((p) => p.content);

  return (
    <div
      className={`bg-gray-900 border ${colors.accent} rounded-xl overflow-hidden animate-fade-in-up`}
      style={{ animationDelay: `${index * 100}ms` }}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: colors.hex }}
          />
          <h3 className="font-semibold text-sm text-gray-100">
            {world.config.world_name || world.analysis.world_name}
          </h3>
        </div>
        <p className="text-xs text-gray-400 mt-1 line-clamp-2">
          {world.analysis.summary || world.config.description}
        </p>
      </div>

      {/* Forecast chart */}
      <div className="px-2 pt-2">
        <ForecastChart forecast={world.forecast} color={colors.hex} />
      </div>

      {/* CLI Badge */}
      <div className="px-4 py-2">
        <CLIBadge
          score={world.cli_score.composite_score}
          zone={world.cli_score.zone}
        />
      </div>

      {/* Perspectives */}
      {perspectives.length > 0 && (
        <div className="px-4 pb-4">
          <p className="text-xs text-gray-500 mb-2 font-medium">Perspectives</p>
          <Perspectives perspectives={perspectives} />
        </div>
      )}

      {/* Action steps */}
      {world.analysis.action_steps.length > 0 && (
        <div className="px-4 pb-4">
          <p className="text-xs text-gray-500 mb-1 font-medium">Next Steps</p>
          <ul className="space-y-1">
            {world.analysis.action_steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-gray-400">
                <span className="text-gray-600 mt-0.5">•</span>
                {step}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
