"use client";

import type { ForecastQuality } from "../../lib/types";

interface Props {
  quality: ForecastQuality | null;
}

function formatMaybe(value: number | null | undefined, suffix = ""): string {
  if (value === null || value === undefined) {
    return "Unavailable";
  }
  return `${value}${suffix}`;
}

export default function ForecastQualityPanel({ quality }: Props) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/80 p-5 shadow-[0_18px_60px_rgba(4,12,24,0.28)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Forecast Quality</div>
          <h3 className="mt-2 text-lg font-semibold text-white">Confidence and validation</h3>
        </div>
        <div className="rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-1 text-xs text-teal-100">
          {quality?.estimated_confidence ?? 0}%
        </div>
      </div>

      {quality ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label="Method" value={quality.method} />
            <Metric label="Confidence label" value={quality.confidence_label} />
            <Metric label="MAE" value={formatMaybe(quality.mae)} />
            <Metric label="MAPE" value={formatMaybe(quality.mape, "%")} />
            <Metric label="Sample size" value={formatMaybe(quality.sample_size)} />
            <Metric label="Holdout" value={formatMaybe(quality.holdout_size)} />
          </div>
          <p className="rounded-2xl border border-white/8 bg-white/4 p-4 text-sm leading-6 text-slate-300">
            {quality.note}
          </p>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-white/3 p-4 text-sm text-slate-500">
          Accuracy metrics or estimated confidence will appear once ForkCast has enough history to evaluate the forecast.
        </div>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
      <div className="text-xs uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}
