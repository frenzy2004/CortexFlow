"use client";

import { startTransition, useState } from "react";

import AgentTracePanel from "../components/chat/AgentTracePanel";
import EvidencePanel from "../components/chat/EvidencePanel";
import ForecastQualityPanel from "../components/chat/ForecastQualityPanel";
import ObservedVariablesPanel from "../components/chat/ObservedVariablesPanel";
import ComparisonTable from "../components/ComparisonTable";
import SynthesisReport from "../components/SynthesisReport";
import WorldGrid from "../components/WorldGrid";
import { useChatCopilot } from "../hooks/useChatCopilot";
import type { ChatMode, ChatMessage, Language, SampleDataset } from "../lib/types";

const LANGUAGES: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ms", label: "Bahasa Melayu" },
  { value: "id", label: "Bahasa Indonesia" },
  { value: "th", label: "Thai" },
  { value: "vi", label: "Vietnamese" },
  { value: "zh", label: "Chinese" },
];

const BATIK_QUERY =
  "I am a Shopee batik seller in Malaysia with RM50,000 to expand over the next 12 months. Should I enter Indonesia, Thailand, or both?";

const QUICK_ACTIONS = [
  {
    label: "Run live",
    description: "Launch the live GLM + Exa workflow.",
    mode: "live" as ChatMode,
    query: BATIK_QUERY,
  },
  {
    label: "Benchmark replay",
    description: "Use the stage-ready batik benchmark story.",
    mode: "benchmark" as ChatMode,
    query: BATIK_QUERY,
  },
  {
    label: "Paste Shopee export",
    description: "Bring your own sales table or CSV.",
    mode: "live" as ChatMode,
    query: "I want to update the forecast using my current store performance. Which ASEAN path looks strongest right now?",
  },
  {
    label: "No CSV? Use sample data",
    description: "Start with a public starter dataset.",
    mode: "live" as ChatMode,
    query: "Use a sample merchant dataset and tell me which expansion path looks strongest for the next 90 days.",
  },
];

const EMPTY_MESSAGES: ChatMessage[] = [
  {
    id: "welcome-assistant",
    role: "assistant",
    content:
      "Describe the merchant decision you want to simulate, paste a sales table if you have one, or load a public sample dataset to start immediately.",
    timestamp: new Date().toISOString(),
  },
];

export default function Home() {
  const { state, sendMessage, reset } = useChatCopilot();
  const [message, setMessage] = useState(BATIK_QUERY);
  const [language, setLanguage] = useState<Language>("en");
  const [mode, setMode] = useState<ChatMode>("live");
  const [salesDataText, setSalesDataText] = useState("");
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);

  const isRunning = state.status === "running";
  const threadMessages = state.messages.length ? state.messages : EMPTY_MESSAGES;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (message.trim().length < 3) {
      return;
    }

    await sendMessage({
      message: message.trim(),
      language,
      mode,
      sales_data_text: salesDataText.trim() || undefined,
      sample_dataset_id: mode === "live" ? selectedSampleId || undefined : undefined,
    });
  };

  const applyAction = (query: string, nextMode: ChatMode, sampleDatasetId: string | null = null) => {
    startTransition(() => {
      setMessage(query);
      setMode(nextMode);
      setSelectedSampleId(sampleDatasetId);
    });
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(249,115,22,0.18),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(20,184,166,0.18),_transparent_28%),linear-gradient(180deg,_#020617_0%,_#071120_52%,_#020617_100%)]">
      <div className="mx-auto flex min-h-screen max-w-[1540px] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <header className="rounded-[30px] border border-white/10 bg-slate-950/70 px-5 py-5 shadow-[0_18px_60px_rgba(2,6,23,0.35)] backdrop-blur">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full border border-teal-300/25 bg-teal-300/10 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-teal-100">
                  Powered by GMI Cloud + GLM + Exa
                </span>
                <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-amber-100">
                  ASEAN Merchant Copilot
                </span>
                <span className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-[11px] uppercase tracking-[0.22em] text-slate-300">
                  {mode === "benchmark" ? "Benchmark Replay" : "Live Session"}
                </span>
              </div>

              <div className="max-w-4xl">
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
                  ForkCast Live Chat Copilot
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300 sm:text-base">
                  Chat with the decision engine, drop in live store data, pull fresh market evidence, and watch three
                  strategic futures update in the same cockpit.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:w-[420px]">
              <HeroStat label="Session mode" value={mode === "benchmark" ? "Stage-safe replay" : "Live orchestration"} />
              <HeroStat label="Models" value="GLM-5.1 primary, DeepSeek backup" />
              <HeroStat label="Data inputs" value={state.salesInputSource || "Prompt only"} />
              <HeroStat label="Current stage" value={state.currentStage ? state.currentStage.replaceAll("_", " ") : "idle"} />
            </div>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm leading-7 text-slate-200">
              Live mode keeps the session visibly live even if the backend switches to a safer baseline forecast or backup
              model. Benchmark Replay is an explicit stage-ready path, not a silent downgrade.
            </div>
            <div className="rounded-[24px] border border-teal-300/15 bg-teal-300/10 p-4 text-sm leading-7 text-teal-50">
              {mode === "benchmark"
                ? "Benchmark Replay is a stage-ready replay of a precomputed benchmark scenario for reliability during demos."
                : "Live mode uses GLM-led orchestration, Exa evidence when available, and your sales history or sample data when provided."}
            </div>
          </div>
        </header>

        <section className="mt-6 grid flex-1 gap-6 xl:grid-cols-[430px_minmax(0,1fr)]">
          <div className="flex min-h-[820px] flex-col rounded-[32px] border border-white/10 bg-slate-950/75 p-4 shadow-[0_24px_80px_rgba(2,6,23,0.36)] backdrop-blur">
            <div className="rounded-[24px] border border-white/8 bg-white/4 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Control Deck</div>
                  <h2 className="mt-2 text-xl font-semibold text-white">Chat and data inputs</h2>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm text-slate-200 transition hover:border-white/20 hover:bg-white/10"
                >
                  New session
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() =>
                      applyAction(
                        action.query,
                        action.mode,
                        action.label === "No CSV? Use sample data" ? state.sampleDatasets[0]?.id || null : null
                      )
                    }
                    className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-left text-sm text-slate-200 transition hover:border-white/20 hover:bg-white/10"
                  >
                    {action.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <ModeToggle mode={mode} onChange={setMode} />
                <label className="space-y-2">
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Output language</span>
                  <select
                    value={language}
                    onChange={(event) => setLanguage(event.target.value as Language)}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/75 px-4 py-3 text-sm text-white outline-none transition focus:border-teal-300/50"
                  >
                    {LANGUAGES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-hidden rounded-[24px] border border-white/8 bg-slate-950/70">
              <div className="border-b border-white/8 px-4 py-3">
                <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Conversation</div>
              </div>
              <div className="max-h-[340px] space-y-3 overflow-y-auto px-4 py-4">
                {threadMessages.map((chatMessage) => (
                  <MessageBubble key={chatMessage.id} message={chatMessage} />
                ))}
              </div>
            </div>

            <form onSubmit={submit} className="mt-4 space-y-4">
              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Prompt</span>
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={5}
                  placeholder="Ask about your next market, budget split, or launch sequence..."
                  className="w-full rounded-[24px] border border-white/10 bg-slate-950/75 px-5 py-4 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-amber-300/55"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Paste sales table or CSV</span>
                <textarea
                  value={salesDataText}
                  onChange={(event) => setSalesDataText(event.target.value)}
                  rows={5}
                  placeholder={"date,revenue,orders\n2026-03-01,580,12\n2026-03-02,605,12"}
                  className="w-full rounded-[24px] border border-white/10 bg-slate-950/75 px-5 py-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-teal-300/55"
                />
              </label>

              <div className="rounded-[24px] border border-white/8 bg-white/4 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs uppercase tracking-[0.2em] text-slate-500">No CSV? Use sample data</div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Load a public starter dataset so people can try ForkCast instantly without preparing an export.
                    </p>
                  </div>
                  <div className="rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-1 text-xs text-teal-100">
                    {state.sampleDatasets.length} starter sets
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  {state.sampleDatasets.map((dataset) => (
                    <SampleDatasetButton
                      key={dataset.id}
                      dataset={dataset}
                      active={selectedSampleId === dataset.id}
                      onClick={() => setSelectedSampleId(selectedSampleId === dataset.id ? null : dataset.id)}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm leading-6 text-slate-400">
                  {mode === "benchmark"
                    ? "Benchmark Replay is the judge-safe walkthrough."
                    : "Live sessions keep the UX live even when ForkCast uses a baseline forecast or backup model under the hood."}
                </p>
                <button
                  type="submit"
                  disabled={isRunning}
                  className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-teal-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isRunning ? "Running session..." : mode === "benchmark" ? "Run Benchmark Replay" : "Run Live Copilot"}
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-6">
            <section className="rounded-[32px] border border-white/10 bg-slate-950/78 p-5 shadow-[0_24px_80px_rgba(2,6,23,0.36)] backdrop-blur">
              <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Decision Board</div>
                  <h2 className="mt-2 text-2xl font-semibold text-white">
                    {state.decomposition?.original_query || message}
                  </h2>
                  {state.lastMessage && <p className="mt-3 text-sm leading-7 text-slate-300">{state.lastMessage}</p>}
                </div>

                <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                  <BoardStat label="Conversation" value={state.conversationId ? "Connected" : "Fresh"} />
                  <BoardStat label="Worlds" value={state.worlds.length ? String(state.worlds.length) : "3"} />
                  <BoardStat label="Sales input" value={state.salesInputSource || "Prompt only"} />
                </div>
              </div>

              {state.decomposition && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <InfoChip label="Market" value={state.decomposition.market} />
                  <InfoChip label="Budget" value={state.decomposition.budget} />
                  <InfoChip label="Timeline" value={state.decomposition.timeline} />
                  <InfoChip label="Risk" value={state.decomposition.risk_tolerance} />
                </div>
              )}
            </section>

            {state.error && (
              <div className="rounded-[24px] border border-rose-300/20 bg-rose-300/10 p-5 text-sm text-rose-100">
                {state.error}
              </div>
            )}

            <WorldGrid worlds={state.worlds} mode={state.mode} />

            {(state.worlds.length > 0 || state.observedVariables.length > 0 || state.agentTrace.length > 0) && (
              <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <div className="space-y-6">
                  <ObservedVariablesPanel variables={state.observedVariables} />
                  <ForecastQualityPanel quality={state.forecastQuality} />
                </div>
                <div className="space-y-6">
                  <EvidencePanel citations={state.citations} />
                  <AgentTracePanel steps={state.agentTrace} />
                </div>
              </div>
            )}

            {state.synthesis && state.worlds.length > 0 && (
              <ComparisonTable worlds={state.worlds} synthesis={state.synthesis} />
            )}

            {state.synthesis && <SynthesisReport report={state.synthesis} />}
          </div>
        </section>

        <footer className="mt-8 px-2 text-center text-xs text-slate-500">
          ForkCast pairs GMI Cloud + GLM reasoning, Exa research, live or sample sales history, and decision-load-aware
          path comparison for ASEAN merchant strategy.
        </footer>
      </div>
    </main>
  );
}

function ModeToggle({
  mode,
  onChange,
}: {
  mode: ChatMode;
  onChange: (mode: ChatMode) => void;
}) {
  return (
    <div className="space-y-2">
      <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Session mode</span>
      <div className="inline-flex rounded-full border border-white/10 bg-slate-950/70 p-1">
        <button
          type="button"
          onClick={() => onChange("live")}
          className={`rounded-full px-4 py-2 text-left transition ${mode === "live" ? "bg-white text-slate-950" : "text-slate-300 hover:text-white"}`}
        >
          <div className="text-sm font-medium">Live</div>
          <div className={`text-[11px] ${mode === "live" ? "text-slate-700" : "text-slate-500"}`}>GLM + Exa</div>
        </button>
        <button
          type="button"
          onClick={() => onChange("benchmark")}
          className={`rounded-full px-4 py-2 text-left transition ${mode === "benchmark" ? "bg-white text-slate-950" : "text-slate-300 hover:text-white"}`}
        >
          <div className="text-sm font-medium">Benchmark Replay</div>
          <div className={`text-[11px] ${mode === "benchmark" ? "text-slate-700" : "text-slate-500"}`}>Stage-safe path</div>
        </button>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isAssistant = message.role !== "user";
  return (
    <div className={`flex ${isAssistant ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[88%] rounded-[22px] px-4 py-3 text-sm leading-7 ${
          isAssistant
            ? "border border-white/8 bg-white/5 text-slate-200"
            : "border border-amber-300/20 bg-amber-300/12 text-amber-50"
        }`}
      >
        <div className="mb-1 text-[11px] uppercase tracking-[0.18em] text-slate-500">{isAssistant ? "Copilot" : "You"}</div>
        <div>{message.content}</div>
      </div>
    </div>
  );
}

function SampleDatasetButton({
  dataset,
  active,
  onClick,
}: {
  dataset: SampleDataset;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[22px] border p-4 text-left transition ${
        active
          ? "border-teal-300/40 bg-teal-300/10"
          : "border-white/8 bg-slate-950/60 hover:border-white/18 hover:bg-white/6"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-white">{dataset.label}</div>
          <p className="mt-2 text-sm leading-6 text-slate-300">{dataset.description}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-300">
          {dataset.rows} rows
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
        <span>{dataset.frequency}</span>
        <span>{dataset.source_label}</span>
      </div>
    </button>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/5 px-4 py-4">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function BoardStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-white/8 bg-white/4 px-4 py-4">
      <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}

function InfoChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[20px] border border-white/8 bg-white/4 px-4 py-4">
      <div className="text-xs uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm text-slate-200">{value}</div>
    </div>
  );
}
