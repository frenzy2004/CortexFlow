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
  borderClass: string;
  bgClass: string;
}> = {
  bull_agent: {
    label: "Bull Analyst",
    icon: TrendingUp,
    accentClass: "text-emerald-500",
    borderClass: "border-l-2 border-emerald-700",
    bgClass: "bg-emerald-950/10",
  },
  bear_agent: {
    label: "Bear Analyst",
    icon: TrendingDown,
    accentClass: "text-rose-500",
    borderClass: "border-l-2 border-rose-800",
    bgClass: "bg-rose-950/10",
  },
  synthesizer: {
    label: "Synthesizer",
    icon: Cpu,
    accentClass: "text-amber-500",
    borderClass: "border-l-2 border-amber-700",
    bgClass: "bg-amber-950/10",
  },
};

function StatusBadge({ status }: { status: AgentState["status"] }) {
  if (status === "idle") return null;
  if (status === "running") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-neutral-500 font-mono-brand">
        <Loader2 className="h-2.5 w-2.5 animate-spin" />
        running
      </span>
    );
  }
  if (status === "complete") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-emerald-700 font-mono-brand">
        <CheckCircle2 className="h-2.5 w-2.5" />
        done
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="flex items-center gap-1 text-[10px] text-rose-700 font-mono-brand">
        <AlertCircle className="h-2.5 w-2.5" />
        error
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
    <div className={`${config.borderClass} ${config.bgClass} animate-fade-in-up`}>
      {/* Header */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2">
          <config.icon className={`h-3 w-3 ${config.accentClass}`} />
          <span className={`text-[10px] font-mono-brand tracking-[0.12em] uppercase font-semibold ${config.accentClass}`}>
            {config.label}
          </span>
          <StatusBadge status={state.status} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-neutral-700 font-mono-brand">{state.steps.length}s</span>
          <ChevronDown
            className={`h-3 w-3 text-neutral-700 transition-transform duration-200 ${collapsed ? "-rotate-90" : ""}`}
          />
        </div>
      </button>

      {/* Steps */}
      {!collapsed && (
        <div className="px-3 pb-3 pt-1 space-y-0.5 max-h-72 overflow-y-auto border-t border-[#1a1814]">
          {state.steps.length === 0 && (
            <p className="text-[10px] text-neutral-700 font-mono-brand py-1">initializing…</p>
          )}
          {state.steps.map((step) => (
            <AgentStep key={step.id} step={step} />
          ))}
          {state.status === "running" && (
            <div className="flex items-center gap-1.5 text-[10px] text-neutral-700 font-mono-brand animate-thinking pt-1">
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
              <span>researching…</span>
            </div>
          )}
          {state.error && (
            <p className="text-[10px] text-rose-600 font-mono-brand mt-1">{state.error}</p>
          )}
        </div>
      )}
    </div>
  );
}
