"use client";

import { useState } from "react";
import { TrendingUp, TrendingDown, Cpu, CheckCircle2, AlertCircle, Loader2, ChevronDown } from "lucide-react";
import type { AgentName, AgentState } from "@/lib/types";
import AgentStep from "./AgentStep";

interface AgentPanelProps {
  agentName: AgentName;
  state: AgentState;
}

const AGENT_CONFIG: Record<AgentName, {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  headerClass: string;
  borderClass: string;
  bgClass: string;
}> = {
  bull_agent: {
    label: "🐂 Bull Analyst",
    icon: TrendingUp,
    accentClass: "text-green-400",
    headerClass: "bg-green-950/40",
    borderClass: "border-green-900",
    bgClass: "bg-green-950/20",
  },
  bear_agent: {
    label: "🐻 Bear Analyst",
    icon: TrendingDown,
    accentClass: "text-red-400",
    headerClass: "bg-red-950/40",
    borderClass: "border-red-900",
    bgClass: "bg-red-950/20",
  },
  synthesizer: {
    label: "⚖️ Synthesizer",
    icon: Cpu,
    accentClass: "text-yellow-400",
    headerClass: "bg-yellow-950/40",
    borderClass: "border-yellow-900",
    bgClass: "bg-yellow-950/20",
  },
};

function StatusBadge({ status }: { status: AgentState["status"] }) {
  if (status === "idle") return null;
  if (status === "running") {
    return (
      <span className="flex items-center gap-1 text-xs text-blue-400">
        <Loader2 className="h-3 w-3 animate-spin" />
        Running
      </span>
    );
  }
  if (status === "complete") {
    return (
      <span className="flex items-center gap-1 text-xs text-green-400">
        <CheckCircle2 className="h-3 w-3" />
        Done
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="flex items-center gap-1 text-xs text-red-400">
        <AlertCircle className="h-3 w-3" />
        Error
      </span>
    );
  }
  return null;
}

export default function AgentPanel({ agentName, state }: AgentPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const config = AGENT_CONFIG[agentName];

  if (state.status === "idle") return null;

  return (
    <div className={`rounded-xl border ${config.borderClass} ${config.bgClass} overflow-hidden`}>
      {/* Header */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        className={`w-full flex items-center justify-between px-4 py-2.5 ${config.headerClass}`}
      >
        <div className="flex items-center gap-2">
          <span className={`text-sm font-semibold ${config.accentClass}`}>{config.label}</span>
          <StatusBadge status={state.status} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">{state.steps.length} steps</span>
          <ChevronDown
            className={`h-4 w-4 text-gray-500 transition-transform ${collapsed ? "-rotate-90" : ""}`}
          />
        </div>
      </button>

      {/* Steps */}
      {!collapsed && (
        <div className="px-4 py-3 space-y-1 max-h-80 overflow-y-auto">
          {state.steps.length === 0 && (
            <p className="text-xs text-gray-600 italic">Starting research…</p>
          )}
          {state.steps.map((step) => (
            <AgentStep key={step.id} step={step} />
          ))}
          {state.status === "running" && (
            <div className="flex items-center gap-1.5 text-xs text-gray-600 animate-thinking pt-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Researching…</span>
            </div>
          )}
          {state.error && (
            <p className="text-xs text-red-400 mt-1">{state.error}</p>
          )}
        </div>
      )}
    </div>
  );
}
