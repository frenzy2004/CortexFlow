"use client";

import ComparisonTable from "../components/ComparisonTable";
import InputPanel from "../components/InputPanel";
import PipelineProgress from "../components/PipelineProgress";
import SynthesisReport from "../components/SynthesisReport";
import WorldGrid from "../components/WorldGrid";
import { useSimulation } from "../hooks/useSimulation";

export default function Home() {
  const { state, simulate, reset } = useSimulation();
  const isActive = state.status !== "idle";
  const displayQuery = state.decomposition?.original_query || "ForkCast is preparing the stage.";

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(245,158,11,0.16),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(20,184,166,0.14),_transparent_30%),linear-gradient(180deg,_#020617_0%,_#071120_52%,_#020617_100%)]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 pb-10 pt-6 sm:px-6 lg:px-8">
        <header className="rounded-full border border-white/10 bg-slate-950/65 px-5 py-4 backdrop-blur">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-orange-300 to-teal-300 text-sm font-semibold text-slate-950">
                FC
              </div>
              <div>
                <h1 className="text-xl font-semibold text-white">ForkCast</h1>
                <p className="text-sm text-slate-400">
                  Lightweight ASEAN merchant decision app powered by GMI Cloud + GLM-backed world analysis.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-xs uppercase tracking-[0.2em] text-teal-100">
                GMI Cloud + GLM
              </span>
              <span className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-xs uppercase tracking-[0.2em] text-slate-300">
                {state.mode === "demo" ? "Demo Mode" : "Live Mode"}
              </span>
              {isActive && (
                <button
                  onClick={reset}
                  className="rounded-full border border-white/10 bg-white/6 px-4 py-2 text-sm text-slate-200 transition hover:border-white/20 hover:bg-white/10"
                >
                  New simulation
                </button>
              )}
            </div>
          </div>
        </header>

        {!isActive ? (
          <section className="py-10">
            <InputPanel onSubmit={simulate} isLoading={false} />
          </section>
        ) : (
          <section className="space-y-8 py-8">
            <div className="rounded-[30px] border border-white/10 bg-slate-950/60 p-6 backdrop-blur">
              <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
                <div>
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Current scenario</div>
                  <h2 className="mt-3 max-w-4xl text-2xl font-semibold leading-tight text-white sm:text-3xl">
                    {displayQuery}
                  </h2>
                  {state.lastMessage && (
                    <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">{state.lastMessage}</p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                  <StatusCard label="Mode" value={state.mode === "demo" ? "Benchmark replay" : "Live pipeline"} />
                  <StatusCard label="Stage" value={state.currentStage ? state.currentStage.replaceAll("_", " ") : "waiting"} />
                  <StatusCard label="Worlds" value={state.worlds.length ? String(state.worlds.length) : "3"} />
                </div>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-2">
                <div className="rounded-[22px] border border-teal-300/15 bg-teal-300/8 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-teal-100/80">Model provenance</div>
                  <p className="mt-2 text-sm leading-6 text-slate-200">
                    ForkCast routes its decision workflow through GMI Cloud APIs, with GLM-backed world analysis shaping
                    the three expansion paths.
                  </p>
                </div>
                <div className="rounded-[22px] border border-white/10 bg-white/4 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Reliability note</div>
                  <p className="mt-2 text-sm leading-6 text-slate-200">
                    {state.mode === "demo"
                      ? "Demo mode is a stage-ready replay of a precomputed benchmark scenario so the roadshow stays reliable under pressure."
                      : "Live mode runs the current three-world workflow on your question. If upstream calls fail, ForkCast falls back to the benchmark replay."}
                  </p>
                </div>
              </div>
            </div>

            <PipelineProgress currentStage={state.currentStage} status={state.status} />

            {state.status === "error" && (
              <div className="rounded-[24px] border border-rose-300/20 bg-rose-300/10 p-5 text-center text-rose-100">
                <p>{state.error}</p>
              </div>
            )}

            {state.worlds.length > 0 && <WorldGrid worlds={state.worlds} mode={state.mode} />}

            {state.status === "done" && state.worlds.length > 0 && (
              <ComparisonTable worlds={state.worlds} synthesis={state.synthesis} />
            )}

            {state.synthesis && <SynthesisReport report={state.synthesis} />}
          </section>
        )}

        <footer className="mt-auto px-2 pt-6 text-center text-xs text-slate-500">
          ForkCast pairs GMI Cloud APIs, GLM-backed world analysis, quantified forecasts, and stress-tested decision
          support for a demo that can survive judge day.
        </footer>
      </div>
    </main>
  );
}

function StatusCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/4 px-4 py-4">
      <div className="text-xs uppercase tracking-[0.22em] text-slate-500">{label}</div>
      <div className="mt-2 text-sm font-medium text-white">{value}</div>
    </div>
  );
}
