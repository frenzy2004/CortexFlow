"use client";

import type { Perspective } from "../lib/types";

const ROLE_CODES: Record<string, string> = {
  "Market Expert": "MK",
  "Regulatory Advisor": "RG",
  "Financial Analyst": "FN",
  "Target Customer": "CU",
};

interface Props {
  perspectives: Perspective[];
}

export default function Perspectives({ perspectives }: Props) {
  return (
    <div className="space-y-3">
      {perspectives.map((perspective) => (
        <div
          key={`${perspective.role}-${perspective.title}`}
          className="rounded-2xl border border-white/8 bg-white/4 px-4 py-4"
        >
          <div className="mb-2 flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-slate-950/70 text-[11px] font-semibold text-slate-300">
              {ROLE_CODES[perspective.role] || "AI"}
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{perspective.role}</div>
              <div className="text-sm font-medium text-white">{perspective.title}</div>
            </div>
          </div>
          <p className="text-sm leading-6 text-slate-400">{perspective.content}</p>
        </div>
      ))}
    </div>
  );
}
