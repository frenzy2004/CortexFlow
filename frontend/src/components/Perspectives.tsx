"use client";

import type { Perspective } from "../lib/types";

const ROLE_ICONS: Record<string, string> = {
  "Market Expert": "📊",
  "Regulatory Advisor": "⚖️",
  "Financial Analyst": "💰",
  "Target Customer": "🛒",
};

interface Props {
  perspectives: Perspective[];
}

export default function Perspectives({ perspectives }: Props) {
  return (
    <div className="space-y-2">
      {perspectives.map((p, i) => (
        <div
          key={i}
          className="bg-gray-800/50 border border-gray-700/50 rounded-lg px-3 py-2.5"
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm">{ROLE_ICONS[p.role] || "📋"}</span>
            <span className="text-xs font-medium text-gray-300">{p.role}</span>
            <span className="text-xs text-gray-500">— {p.title}</span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">{p.content}</p>
        </div>
      ))}
    </div>
  );
}
