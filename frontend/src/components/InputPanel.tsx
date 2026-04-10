"use client";

import { useState } from "react";
import type { Language, SimulationMode } from "../lib/types";

const LANGUAGES: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ms", label: "Bahasa Melayu" },
  { value: "id", label: "Bahasa Indonesia" },
  { value: "th", label: "Thai" },
  { value: "vi", label: "Vietnamese" },
  { value: "zh", label: "Chinese" },
];

const HERO_QUERY =
  "I am a Shopee batik seller in Malaysia with RM50,000 to expand over the next 12 months. Should I enter Indonesia, Thailand, or both?";

const PRESET_QUERIES = [
  {
    label: "Batik seller demo",
    description: "The stage-ready ASEAN expansion story.",
    query: HERO_QUERY,
  },
  {
    label: "Premium Thailand path",
    description: "Test the slower, cleaner brand-first angle.",
    query:
      "I run a Malaysian batik label with RM50,000. Should I focus on a premium Thailand launch before touching Indonesia?",
  },
  {
    label: "Dual launch stress test",
    description: "See how a bold multi-market play behaves under pressure.",
    query:
      "I sell batik apparel on Shopee Malaysia with RM50,000. What happens if I launch in Indonesia and Thailand at the same time?",
  },
];

interface Props {
  onSubmit: (query: string, language: Language, mode: SimulationMode) => void;
  isLoading: boolean;
}

export default function InputPanel({ onSubmit, isLoading }: Props) {
  const [query, setQuery] = useState(HERO_QUERY);
  const [language, setLanguage] = useState<Language>("en");
  const [mode, setMode] = useState<SimulationMode>("demo");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim().length >= 10) {
      onSubmit(query.trim(), language, mode);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-[28px] border border-white/12 bg-white/6 p-6 shadow-[0_24px_80px_rgba(10,20,30,0.35)] backdrop-blur">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-teal-100">
              GMI Cloud + GLM
            </span>
            <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-amber-100">
              ASEAN Merchant Productivity App
            </span>
            <span className="text-sm text-slate-300">
              Three futures. Quantified forecasts. Stress-tested recommendation.
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-3">
              <h3 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Fork the future before you spend the budget.
              </h3>
              <p className="max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
                Start with the batik seller benchmark replay for a reliable roadshow, or switch to live mode to run the
                current three-world workflow through GMI Cloud on your own expansion question.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
              <StatCard label="Worlds" value="3" caption="Distinct expansion paths" />
              <StatCard label="Forecast Horizon" value="90d" caption="Quantified revenue view" />
              <StatCard label="Stress Tests" value="3" caption="Compliance, delay, budget cut" />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto]">
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Run Mode</p>
              <div className="inline-flex rounded-full border border-white/10 bg-slate-950/70 p-1">
                <ModeButton
                  active={mode === "demo"}
                  label="Demo"
                  description="Benchmark replay"
                  onClick={() => setMode("demo")}
                />
                <ModeButton
                  active={mode === "live"}
                  label="Live"
                  description="3 live calls"
                  onClick={() => setMode("live")}
                />
              </div>
            </div>

            <label className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Output Language</span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value as Language)}
                className="w-full rounded-2xl border border-white/12 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition focus:border-teal-300/60"
                disabled={isLoading}
              >
                {LANGUAGES.map((languageOption) => (
                  <option key={languageOption.value} value={languageOption.value}>
                    {languageOption.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => {
                setMode("demo");
                setQuery(HERO_QUERY);
              }}
              className="rounded-2xl border border-teal-300/25 bg-teal-300/10 px-4 py-3 text-left text-sm text-teal-50 transition hover:border-teal-200/50 hover:bg-teal-300/14"
            >
              <div className="font-medium">Load batik demo</div>
              <div className="mt-1 text-xs text-teal-100/80">Stage-ready benchmark replay for judging.</div>
            </button>
          </div>

          <div className="space-y-3">
            <label className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">Business Question</span>
              <textarea
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Describe the expansion decision you want ForkCast to simulate..."
                rows={5}
                className="w-full rounded-[24px] border border-white/10 bg-slate-950/75 px-5 py-4 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/55"
                disabled={isLoading}
              />
            </label>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {PRESET_QUERIES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setQuery(preset.query)}
                    className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-white/20 hover:bg-white/10"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={isLoading || query.trim().length < 10}
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-teal-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mode === "demo" ? "Run the batik demo" : "Run live simulation"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {PRESET_QUERIES.map((preset) => (
          <button
            key={preset.description}
            type="button"
            onClick={() => setQuery(preset.query)}
            className="rounded-[22px] border border-white/10 bg-slate-950/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-300/40 hover:bg-slate-950/80"
          >
            <div className="text-sm font-medium text-white">{preset.label}</div>
            <div className="mt-2 text-sm leading-6 text-slate-400">{preset.description}</div>
          </button>
        ))}
      </div>
    </form>
  );
}

function StatCard({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-slate-950/65 px-4 py-4">
      <div className="text-xs uppercase tracking-[0.24em] text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-white">{value}</div>
      <div className="mt-1 text-sm text-slate-400">{caption}</div>
    </div>
  );
}

function ModeButton({
  active,
  label,
  description,
  onClick,
}: {
  active: boolean;
  label: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-left transition ${
        active ? "bg-white text-slate-950" : "text-slate-300 hover:text-white"
      }`}
    >
      <div className="text-sm font-medium">{label}</div>
      <div className={`text-[11px] ${active ? "text-slate-700" : "text-slate-500"}`}>{description}</div>
    </button>
  );
}
