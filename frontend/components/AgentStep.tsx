"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Globe, Code2, Brain, CheckCircle2 } from "lucide-react";
import type { AgentStep as AgentStepType } from "@/lib/types";

interface AgentStepProps {
  step: AgentStepType;
}

const STEP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  thinking: Brain,
  tool_call: Code2,
  tool_result: CheckCircle2,
  browser_action: Globe,
  conclusion: CheckCircle2,
};

const STEP_COLORS: Record<string, string> = {
  thinking: "text-neutral-600",
  tool_call: "text-sky-700",
  tool_result: "text-emerald-700",
  browser_action: "text-violet-700",
  conclusion: "text-amber-600",
};

export default function AgentStep({ step }: AgentStepProps) {
  const [expanded, setExpanded] = useState(step.type === "thinking");

  const Icon = STEP_ICONS[step.type] || Brain;
  const color = STEP_COLORS[step.type] || "text-neutral-600";
  const isCollapsible = step.type === "tool_result" || (step.content?.length ?? 0) > 200;

  return (
    <div className="text-[11px] font-mono-brand">
      <button
        className="flex items-start gap-1.5 w-full text-left group py-0.5"
        onClick={() => isCollapsible && setExpanded((v) => !v)}
      >
        <Icon className={`h-3 w-3 mt-0.5 flex-shrink-0 ${color}`} />
        <div className="flex-1 min-w-0">
          {step.type === "thinking" && (
            <span className="text-neutral-600 italic leading-relaxed">
              {expanded
                ? step.content
                : step.content.slice(0, 120) + (step.content.length > 120 ? "…" : "")}
            </span>
          )}
          {step.type === "tool_call" && (
            <span className="text-sky-800">
              <span className="text-sky-700">{step.toolName ?? "tool"}</span>
              {step.toolArgs && (
                <span className="text-neutral-700 ml-1">
                  ({Object.entries(step.toolArgs)
                    .map(([k, v]) => `${k}="${String(v).slice(0, 40)}"`)
                    .join(", ")})
                </span>
              )}
            </span>
          )}
          {step.type === "tool_result" && (
            <span className="text-emerald-800">
              {expanded
                ? step.content
                : step.content.slice(0, 80) + (step.content.length > 80 ? "…" : "")}
            </span>
          )}
          {step.type === "browser_action" && (
            <div>
              <div className="flex items-center gap-1 text-violet-700">
                <Globe className="h-2.5 w-2.5" />
                <span className="truncate">{step.url?.slice(0, 60) ?? step.content.slice(0, 60)}</span>
              </div>
              {step.screenshot && expanded && (
                <img
                  src={`data:image/png;base64,${step.screenshot}`}
                  alt="Browser screenshot"
                  className="mt-1.5 rounded-sm border border-[#1e1c18] max-w-full"
                  style={{ maxHeight: "140px", objectFit: "cover", objectPosition: "top" }}
                />
              )}
              {step.screenshot && !expanded && (
                <div className="mt-0.5 text-neutral-700">[screenshot — click to expand]</div>
              )}
            </div>
          )}
          {step.type === "conclusion" && (
            <span className="text-amber-700 leading-relaxed">
              {step.content.slice(0, 150)}
              {step.content.length > 150 && (expanded ? step.content.slice(150) : "…")}
            </span>
          )}
        </div>
        {isCollapsible && (
          <span className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            {expanded ? (
              <ChevronDown className="h-2.5 w-2.5 text-neutral-700" />
            ) : (
              <ChevronRight className="h-2.5 w-2.5 text-neutral-700" />
            )}
          </span>
        )}
      </button>
    </div>
  );
}
