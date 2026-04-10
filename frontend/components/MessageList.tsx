"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/lib/types";
import UserMessage from "./UserMessage";
import ForecastResponse from "./ForecastResponse";

interface MessageListProps {
  messages: Message[];
  onForecastComplete?: () => void;
}

export default function MessageList({ messages, onForecastComplete }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="text-center max-w-lg">
          {/* Brand mark */}
          <div className="inline-flex items-end gap-[3px] mb-8">
            <div className="w-[3px] h-5 bg-amber-500/40 rounded-sm" />
            <div className="w-[3px] h-8 bg-amber-500/60 rounded-sm" />
            <div className="w-[3px] h-4 bg-amber-500/30 rounded-sm" />
          </div>

          <h2 className="font-serif text-4xl font-semibold text-neutral-100 mb-4 leading-[1.15] tracking-tight">
            What&rsquo;s your<br />market call?
          </h2>

          <p className="text-neutral-500 text-sm leading-relaxed max-w-xs mx-auto">
            A Bull agent and a Bear agent debate the evidence.
            A Synthesizer weighs both sides and delivers a probability-weighted verdict.
          </p>

          <div className="mt-10 flex items-center justify-center gap-4 text-[9px] text-neutral-700 font-mono-brand tracking-[0.2em] uppercase">
            <span className="text-emerald-800">Bull Analyst</span>
            <span className="w-6 h-px bg-[#1e1c18]" />
            <span className="text-rose-900">Bear Analyst</span>
            <span className="w-6 h-px bg-[#1e1c18]" />
            <span className="text-amber-900">Synthesizer</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-8 space-y-8">
      {messages.map((msg) => (
        <div key={msg.id}>
          {msg.role === "user" ? (
            <UserMessage content={msg.content} />
          ) : (
            <ForecastResponse
              message={msg}
              onComplete={msg.isStreaming ? onForecastComplete : undefined}
            />
          )}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
