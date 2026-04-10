import type { ForecastResult } from "@/lib/types";

interface FinalForecastProps {
  forecast: ForecastResult;
}

function ProbabilityBar({ value }: { value: number }) {
  const color =
    value >= 65 ? "bg-emerald-600" : value <= 35 ? "bg-rose-700" : "bg-amber-600";

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-baseline">
        <span className="text-[10px] text-neutral-600 font-mono-brand tracking-widest uppercase">Probability</span>
        <span className="font-mono-brand text-xl text-neutral-200 tabular-nums">{value}%</span>
      </div>
      <div className="h-1.5 bg-[#1a1814] rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full animate-bar-expand`}
          style={{ width: `${value}%` }}
        />
      </div>
      <div className="flex justify-between text-[9px] text-neutral-700 font-mono-brand">
        <span>0 — impossible</span>
        <span>100 — certain</span>
      </div>
    </div>
  );
}

export default function FinalForecast({ forecast }: FinalForecastProps) {
  const isPositive = forecast.verdict.includes("YES") || forecast.verdict.includes("LIKELY");
  const isNegative = forecast.verdict.includes("NO") || forecast.verdict.includes("PROBABLY NOT");

  const verdictColor = isPositive
    ? "text-emerald-400"
    : isNegative
    ? "text-rose-400"
    : "text-amber-400";

  const accentBorder = isPositive
    ? "border-l-2 border-emerald-700 bg-emerald-950/10"
    : isNegative
    ? "border-l-2 border-rose-800 bg-rose-950/10"
    : "border-l-2 border-amber-700 bg-amber-950/10";

  return (
    <div className="animate-fade-in-up space-y-4">
      {/* Section divider */}
      <div className="flex items-center gap-4">
        <div className="flex-1 h-px bg-[#1e1c18]" />
        <span className="text-[9px] text-neutral-700 font-mono-brand tracking-[0.2em] uppercase whitespace-nowrap">
          Verdict
        </span>
        <div className="flex-1 h-px bg-[#1e1c18]" />
      </div>

      <div className={`${accentBorder} px-5 py-4 space-y-5`}>
        {/* Verdict + Confidence */}
        <div className="flex items-start justify-between gap-6">
          <p className={`font-serif text-2xl font-semibold leading-tight ${verdictColor}`}>
            {forecast.verdict}
          </p>
          <div className="text-right flex-shrink-0">
            <p className="text-[9px] text-neutral-600 font-mono-brand tracking-widest uppercase mb-0.5">
              Confidence
            </p>
            <p className="font-mono-brand text-lg text-neutral-400 tabular-nums">
              {forecast.confidence}%
            </p>
          </div>
        </div>

        {/* Probability bar */}
        <ProbabilityBar value={forecast.probability} />

        {/* Summary */}
        {forecast.summary && (
          <p className="text-sm text-neutral-400 leading-relaxed border-t border-[#1a1814] pt-4">
            {forecast.summary}
          </p>
        )}

        {/* Bull / Bear evidence */}
        {(forecast.bullPoints.length > 0 || forecast.bearPoints.length > 0) && (
          <div className="grid grid-cols-2 gap-5 border-t border-[#1a1814] pt-4">
            {forecast.bullPoints.length > 0 && (
              <div className="space-y-2">
                <p className="text-[9px] text-emerald-700 font-mono-brand tracking-[0.15em] uppercase font-semibold">
                  Bull case
                </p>
                <ul className="space-y-1.5">
                  {forecast.bullPoints.map((p, i) => (
                    <li key={i} className="text-xs text-neutral-500 leading-relaxed flex gap-2">
                      <span className="text-emerald-800 flex-shrink-0 mt-0.5">+</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {forecast.bearPoints.length > 0 && (
              <div className="space-y-2">
                <p className="text-[9px] text-rose-800 font-mono-brand tracking-[0.15em] uppercase font-semibold">
                  Bear case
                </p>
                <ul className="space-y-1.5">
                  {forecast.bearPoints.map((p, i) => (
                    <li key={i} className="text-xs text-neutral-500 leading-relaxed flex gap-2">
                      <span className="text-rose-900 flex-shrink-0 mt-0.5">−</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
