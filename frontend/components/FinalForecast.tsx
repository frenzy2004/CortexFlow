import type { ForecastResult } from "@/lib/types";

interface FinalForecastProps {
  forecast: ForecastResult;
}

function ProbabilityBar({ value }: { value: number }) {
  const color =
    value >= 65 ? "bg-green-500" : value <= 35 ? "bg-red-500" : "bg-yellow-500";

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-400">
        <span>0%</span>
        <span className="font-semibold text-white text-sm">{value}%</span>
        <span>100%</span>
      </div>
      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-1000`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function FinalForecast({ forecast }: FinalForecastProps) {
  const verdictColor =
    forecast.verdict.includes("YES") || forecast.verdict.includes("LIKELY")
      ? "text-green-400"
      : forecast.verdict.includes("NO") || forecast.verdict.includes("PROBABLY NOT")
      ? "text-red-400"
      : "text-yellow-400";

  return (
    <div className="rounded-xl border border-yellow-900 bg-yellow-950/20 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-yellow-400">⚖️ Synthesis & Final Forecast</h3>
        <span className="text-xs text-gray-500">Confidence: {forecast.confidence}%</span>
      </div>

      {/* Verdict */}
      <div className="text-center py-2">
        <p className={`text-2xl font-bold tracking-wide ${verdictColor}`}>{forecast.verdict}</p>
      </div>

      {/* Probability bar */}
      <ProbabilityBar value={forecast.probability} />

      {/* Summary */}
      {forecast.summary && (
        <p className="text-sm text-gray-300 leading-relaxed">{forecast.summary}</p>
      )}

      {/* Bull / Bear points */}
      {(forecast.bullPoints.length > 0 || forecast.bearPoints.length > 0) && (
        <div className="grid grid-cols-2 gap-3 text-xs">
          {forecast.bullPoints.length > 0 && (
            <div className="space-y-1">
              <p className="text-green-400 font-semibold">Bull evidence</p>
              {forecast.bullPoints.map((p, i) => (
                <p key={i} className="text-gray-400">• {p}</p>
              ))}
            </div>
          )}
          {forecast.bearPoints.length > 0 && (
            <div className="space-y-1">
              <p className="text-red-400 font-semibold">Bear risks</p>
              {forecast.bearPoints.map((p, i) => (
                <p key={i} className="text-gray-400">• {p}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
