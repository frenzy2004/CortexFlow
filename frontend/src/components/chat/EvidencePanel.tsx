"use client";

import type { Citation } from "../../lib/types";

interface Props {
  citations: Citation[];
}

export default function EvidencePanel({ citations }: Props) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-slate-950/80 p-5 shadow-[0_18px_60px_rgba(4,12,24,0.28)]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Evidence</div>
          <h3 className="mt-2 text-lg font-semibold text-white">Fresh citations and benchmark sources</h3>
        </div>
        <div className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-xs text-slate-300">
          {citations.length} links
        </div>
      </div>

      {citations.length ? (
        <div className="mt-4 space-y-3">
          {citations.map((citation) => (
            <a
              key={citation.id}
              href={citation.url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-2xl border border-white/8 bg-white/4 p-4 transition hover:border-teal-300/35 hover:bg-white/6"
            >
              <div className="text-sm font-medium text-white">{citation.title}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">{citation.source}</div>
              <p className="mt-3 text-sm leading-6 text-slate-300">{citation.snippet}</p>
              {(citation.freshness || citation.published_at) && (
                <div className="mt-3 text-xs text-teal-100/75">{citation.freshness || citation.published_at}</div>
              )}
            </a>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-white/10 bg-white/3 p-4 text-sm text-slate-500">
          Exa evidence will appear here when fresh market or compliance signals are available.
        </div>
      )}
    </section>
  );
}
