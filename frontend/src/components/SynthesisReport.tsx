"use client";

import type { SynthesisReport as SynthesisReportType } from "../lib/types";

interface Props {
  report: SynthesisReportType;
}

export default function SynthesisReport({ report }: Props) {
  return (
    <section className="overflow-hidden rounded-[32px] border border-amber-300/20 bg-slate-950/85 shadow-[0_24px_70px_rgba(4,12,24,0.3)]">
      <div className="border-b border-white/8 bg-gradient-to-r from-amber-300/12 via-orange-300/6 to-teal-300/10 px-6 py-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-slate-400">Final recommendation</div>
            <h3 className="mt-2 text-3xl font-semibold text-white">{report.recommended_path}</h3>
          </div>
          <div className="rounded-full border border-amber-300/25 bg-amber-300/10 px-4 py-2 text-sm text-amber-100">
            Confidence: {report.confidence}
          </div>
        </div>
      </div>

      <div className="space-y-8 px-6 py-6">
        <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[24px] border border-white/8 bg-white/4 p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Executive summary</div>
            <p className="mt-3 text-base leading-8 text-white">{report.executive_summary}</p>
          </div>

          <div className="rounded-[24px] border border-white/8 bg-white/4 p-5">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Judge-ready next steps</div>
            <ol className="mt-3 space-y-2">
              {report.next_steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm leading-6 text-slate-300">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-slate-950/70 text-xs text-slate-400">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="rounded-[24px] border border-white/8 bg-white/4 p-5">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Why this path wins</div>
          <div className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-300">{report.detailed_reasoning}</div>
        </div>

        <div className="rounded-[24px] border border-white/8 bg-white/4 p-5">
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Key risks to manage</div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {report.key_risks.map((risk) => (
              <div key={risk} className="rounded-2xl border border-white/8 bg-slate-950/70 p-4 text-sm leading-6 text-slate-300">
                {risk}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
