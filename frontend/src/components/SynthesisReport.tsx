"use client";

import type { SynthesisReport as SynthesisReportType } from "../lib/types";

interface Props {
  report: SynthesisReportType;
}

export default function SynthesisReport({ report }: Props) {
  return (
    <div className="bg-gray-900 border border-violet-500/20 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-800 bg-gradient-to-r from-violet-600/10 to-cyan-600/10">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-100">
            Final Recommendation
          </h3>
          <span className="text-xs px-2 py-1 rounded-full bg-violet-500/20 text-violet-300">
            Confidence: {report.confidence}
          </span>
        </div>
        <p className="text-sm text-violet-300 font-medium mt-1">
          {report.recommended_path}
        </p>
      </div>

      <div className="p-6 space-y-6">
        {/* Executive summary */}
        <div>
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            Executive Summary
          </h4>
          <p className="text-sm text-gray-300 leading-relaxed">
            {report.executive_summary}
          </p>
        </div>

        {/* Detailed reasoning */}
        <div>
          <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            Detailed Analysis
          </h4>
          <div className="text-sm text-gray-400 leading-relaxed whitespace-pre-line">
            {report.detailed_reasoning}
          </div>
        </div>

        {/* Key risks & next steps side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-xs font-medium text-red-400 uppercase tracking-wider mb-2">
              Key Risks
            </h4>
            <ul className="space-y-1.5">
              {report.key_risks.map((risk, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-gray-400">
                  <span className="text-red-500 mt-0.5 shrink-0">!</span>
                  {risk}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-medium text-emerald-400 uppercase tracking-wider mb-2">
              Next Steps
            </h4>
            <ol className="space-y-1.5">
              {report.next_steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-gray-400">
                  <span className="text-emerald-500 mt-0.5 shrink-0 font-mono">
                    {i + 1}.
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
