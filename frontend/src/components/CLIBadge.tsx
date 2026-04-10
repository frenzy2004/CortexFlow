"use client";

import type { CLIZone } from "../lib/types";

const ZONE_STYLES: Record<CLIZone, { ring: string; text: string; bg: string; label: string }> = {
  green: {
    ring: "ring-emerald-500",
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    label: "Decide Now",
  },
  yellow: {
    ring: "ring-yellow-500",
    text: "text-yellow-400",
    bg: "bg-yellow-500/10",
    label: "Needs Framework",
  },
  red: {
    ring: "ring-red-500",
    text: "text-red-400",
    bg: "bg-red-500/10",
    label: "Deep Work Required",
  },
};

interface Props {
  score: number;
  zone: CLIZone;
}

export default function CLIBadge({ score, zone }: Props) {
  const style = ZONE_STYLES[zone];

  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg ${style.bg}`}>
      <div
        className={`w-12 h-12 rounded-full ring-2 ${style.ring} flex items-center justify-center`}
      >
        <span className={`text-lg font-bold ${style.text}`}>{score}</span>
      </div>
      <div>
        <p className="text-xs text-gray-400">Cognitive Load</p>
        <p className={`text-sm font-medium ${style.text}`}>{style.label}</p>
      </div>
    </div>
  );
}
