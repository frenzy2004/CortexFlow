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
  thinking: "text-gray-400",
  tool_call: "text-blue-400",
  tool_result: "text-green-400",
  browser_action: "text-purple-400",
  conclusion: "text-yellow-400",
};

export default function AgentStep({ step }: AgentStepProps) {
  const [expanded, setExpanded] = useState(step.type === "thinking");

  const Icon = STEP_ICONS[step.type] || Brain;
  const color = STEP_COLORS[step.type] || "text-gray-400";
  const isCollapsible = step.type === "tool_result" || (step.content?.length ?? 0) > 200;

  return (
    <div className="text-xs">
      {/* Step header */}
      <button
        className="flex items-start gap-2 w-full text-left group py-1"
        onClick={() => isCollapsible && setExpanded((v) => !v)}
      >
        <Icon className={`h-3.5 w-3.5 mt-0.5 flex-shrink-0 ${color}`} />
        <div className="flex-1 min-w-0">
          {step.type === "thinking" && (
            <span className="text-gray-400 italic leading-relaxed">
              {expanded
                ? step.content
                : step.content.slice(0, 120) + (step.content.length > 120 ? "…" : "")}
            </span>
          )}
          {step.type === "tool_call" && (
            <span className="text-blue-300">
              <span className="font-mono text-blue-400">{step.toolName ?? "tool"}</span>
              {step.toolArgs && (
                <span className="text-gray-500 ml-1">
                  ({Object.entries(step.toolArgs)
                    .map(([k, v]) => `${k}="${String(v).slice(0, 40)}"`)
                    .join(", ")})
                </span>
              )}
            </span>
          )}
          {step.type === "tool_result" && (
            <span className="text-green-300">
              {expanded
                ? step.content
                : step.content.slice(0, 80) + (step.content.length > 80 ? "…" : "")}
            </span>
          )}
          {step.type === "browser_action" && (
            <div>
              <div className="flex items-center gap-1 text-purple-300">
                <Globe className="h-3 w-3" />
                <span className="font-mono truncate">{step.url?.slice(0, 60) ?? step.content.slice(0, 60)}</span>
              </div>
              {step.screenshot && expanded && (
                <img
                  src={`data:image/png;base64,${step.screenshot}`}
                  alt="Browser screenshot"
                  className="mt-1.5 rounded border border-gray-700 max-w-full"
                  style={{ maxHeight: "160px", objectFit: "cover", objectPosition: "top" }}
                />
              )}
              {step.screenshot && !expanded && (
                <div className="mt-1 text-gray-600 text-xs">[Screenshot captured — click to expand]</div>
              )}
            </div>
          )}
          {step.type === "conclusion" && (
            <span className="text-yellow-200 font-medium leading-relaxed">
              {step.content.slice(0, 150)}
              {step.content.length > 150 && (expanded ? step.content.slice(150) : "…")}
            </span>
          )}
        </div>
        {isCollapsible && (
          <span className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            {expanded ? (
              <ChevronDown className="h-3 w-3 text-gray-600" />
            ) : (
              <ChevronRight className="h-3 w-3 text-gray-600" />
            )}
          </span>
        )}
      </button>
    </div>
  );
}
