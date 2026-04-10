"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import type { ForecastData } from "../lib/types";

interface Props {
  forecast: ForecastData;
  color: string;
}

export default function ForecastChart({ forecast, color }: Props) {
  if (!forecast.point_forecast.length) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-gray-600">
        Forecast loading...
      </div>
    );
  }

  const histSample = sampleEvery(forecast.historical, 7);
  const histDates = sampleEvery(forecast.dates_historical, 7);

  const historicalData = histSample.map((val, i) => ({
    date: formatDate(histDates[i]),
    historical: val,
    idx: i,
  }));

  const forecastData = forecast.point_forecast.map((val, i) => ({
    date: formatDate(forecast.dates_forecast[i]),
    forecast: val,
    p10: forecast.p10[i],
    p90: forecast.p90[i],
    idx: historicalData.length + i,
  }));

  const boundaryIdx = historicalData.length;
  const combined = [
    ...historicalData.map((d) => ({ ...d, forecast: undefined, p10: undefined, p90: undefined })),
    ...forecastData.map((d) => ({ ...d, historical: undefined })),
  ];

  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={combined} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id={`band-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.2} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tick={{ fontSize: 9, fill: "#6b7280" }}
            interval="preserveStartEnd"
            tickLine={false}
            axisLine={{ stroke: "#374151" }}
          />
          <YAxis
            tick={{ fontSize: 9, fill: "#6b7280" }}
            tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
            width={36}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1f2937",
              border: "1px solid #374151",
              borderRadius: "8px",
              fontSize: "11px",
            }}
            labelStyle={{ color: "#9ca3af" }}
            formatter={(value, name) => {
              const v = typeof value === "number" ? value : 0;
              const label = name === "p90" ? "Best case" : name === "p10" ? "Worst case" : String(name);
              return [`RM ${v.toFixed(0)}`, label];
            }}
          />
          <ReferenceLine x={combined[boundaryIdx]?.date} stroke="#4b5563" strokeDasharray="3 3" />
          {/* Confidence band */}
          <Area
            type="monotone"
            dataKey="p90"
            stroke="none"
            fill="transparent"
            connectNulls={false}
          />
          <Area
            type="monotone"
            dataKey="p10"
            stroke="none"
            fill={`url(#band-${color})`}
            connectNulls={false}
          />
          {/* Historical */}
          <Area
            type="monotone"
            dataKey="historical"
            stroke="#6b7280"
            strokeWidth={1}
            strokeDasharray="4 2"
            fill="none"
            connectNulls={false}
          />
          {/* Forecast */}
          <Area
            type="monotone"
            dataKey="forecast"
            stroke={color}
            strokeWidth={2}
            fill="none"
            connectNulls={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function sampleEvery<T>(arr: T[], n: number): T[] {
  return arr.filter((_, i) => i % n === 0);
}

function formatDate(d: string | undefined): string {
  if (!d) return "";
  const parts = d.split("-");
  return `${parts[1]}/${parts[2]}`;
}
