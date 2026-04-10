"use client";

import { useSimulation } from "../hooks/useSimulation";
import InputPanel from "../components/InputPanel";
import PipelineProgress from "../components/PipelineProgress";
import WorldGrid from "../components/WorldGrid";
import ComparisonTable from "../components/ComparisonTable";
import SynthesisReport from "../components/SynthesisReport";

export default function Home() {
  const { state, simulate, reset } = useSimulation();

  const isActive = state.status === "running" || state.status === "done";

  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-sm font-bold">
              F
            </div>
            <h1 className="text-xl font-semibold tracking-tight">ForkCast</h1>
            <span className="text-xs text-gray-500 hidden sm:inline">
              Parallel Futures Simulator
            </span>
          </div>
          {isActive && (
            <button
              onClick={reset}
              className="text-sm text-gray-400 hover:text-white transition-colors px-3 py-1.5 rounded-md hover:bg-gray-800"
            >
              New Simulation
            </button>
          )}
        </div>
      </header>

      {/* Content */}
      <div className="flex-1">
        {!isActive ? (
          <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold tracking-tight mb-4">
                Fork the Future
              </h2>
              <p className="text-lg text-gray-400 max-w-xl mx-auto">
                Describe your business decision and get three parallel futures
                — each analyzed by AI stakeholders, grounded in quantitative
                forecasts, and scored for cognitive load.
              </p>
            </div>
            <InputPanel onSubmit={simulate} isLoading={false} />
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
            {/* Query display */}
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Simulating</p>
              <p className="text-lg font-medium text-gray-200 max-w-2xl mx-auto">
                &ldquo;{state.decomposition?.original_query || "..."}&rdquo;
              </p>
            </div>

            {/* Pipeline progress */}
            <PipelineProgress
              currentStage={state.currentStage}
              status={state.status}
            />

            {/* Error state */}
            {state.status === "error" && (
              <div className="bg-red-950/50 border border-red-800 rounded-lg p-4 text-center">
                <p className="text-red-300">{state.error}</p>
                <button
                  onClick={reset}
                  className="mt-3 text-sm text-red-400 hover:text-red-200 underline"
                >
                  Try again
                </button>
              </div>
            )}

            {/* World grid */}
            {state.worlds.length > 0 && (
              <WorldGrid worlds={state.worlds} />
            )}

            {/* Comparison table */}
            {state.status === "done" && state.worlds.length > 0 && (
              <div className="animate-fade-in-up">
                <ComparisonTable worlds={state.worlds} />
              </div>
            )}

            {/* Synthesis report */}
            {state.synthesis && (
              <div className="animate-fade-in-up">
                <SynthesisReport report={state.synthesis} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-800 px-6 py-4 text-center text-xs text-gray-600">
        ForkCast — Powered by GLM-5.1 via Z.ai + GMI Cloud &middot; TimesFM
        2.5 Forecasting &middot; TRIBE v2 Cognitive Load Framework
      </footer>
    </main>
  );
}
