"use client";

import type { CLIZone } from "../lib/types";

const ZONE_STYLES: Record<CLIZone, { label: string; accent: string; chip: string }> = {
  green: {
    label: "Low decision drag",
    accent: "text-emerald-300",
    chip: "border-emerald-300/30 bg-emerald-300/10",
  },
  yellow: {
    label: "Needs structure",
    accent: "text-amber-200",
    chip: "border-amber-300/30 bg-amber-300/10",
  },
  red: {
    label: "Heavy coordination load",
    accent: "text-rose-200",
    chip: "border-rose-300/30 bg-rose-300/10",
  },
};

interface Props {
  score: number;
  zone: CLIZone;
}

export default function CLIBadge({ score, zone }: Props) {
  if (score <= 0) {
    return (
      <div className="rounded-2xl border border-white/8 bg-white/4 px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Cognitive Load</div>
            <div className="mt-1 text-sm font-medium text-slate-300">Scoring in progress</div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold text-white">--</div>
            <div className="text-xs text-slate-500">/100</div>
          </div>
        </div>
      </div>
    );
  }

  const style = ZONE_STYLES[zone];

  return (
    <div className={`rounded-2xl border ${style.chip} px-4 py-3`}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Cognitive Load</div>
          <div className={`mt-1 text-sm font-medium ${style.accent}`}>{style.label}</div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold text-white">{score}</div>
          <div className="text-xs text-slate-500">/100</div>
        </div>
      </div>
    </div>
  );
}
