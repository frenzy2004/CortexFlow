"use client";

import { useState, useRef, KeyboardEvent } from "react";
import { Send, Loader2 } from "lucide-react";

interface ChatInputProps {
  onSubmit: (question: string) => void;
  disabled?: boolean;
}

const EXAMPLE_QUESTIONS = [
  "Will Shopee's GMV in Vietnam grow >20% this quarter?",
  "Is TikTok Shop poised to overtake Lazada in Thailand by end of 2026?",
  "Will SEA cross-border tariff reforms boost Shopify merchants?",
];

export default function ChatInput({ onSubmit, disabled = false }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = () => {
    const q = value.trim();
    if (!q || disabled) return;
    onSubmit(q);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-[#1e1c18] bg-[#0c0b09] px-4 py-4">
      {/* Example questions */}
      {!disabled && value === "" && (
        <div className="flex flex-wrap gap-2 mb-4 justify-center">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => {
                setValue(q);
                textareaRef.current?.focus();
              }}
              className="text-[10px] font-mono-brand px-3 py-1.5 border border-[#272320] text-neutral-600
                         hover:border-neutral-700 hover:text-neutral-400 transition-colors rounded-sm
                         tracking-wide"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input row */}
      <div className="max-w-4xl mx-auto flex items-end gap-3">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a SEA e-commerce forecast question…"
            disabled={disabled}
            rows={1}
            className="w-full resize-none border border-[#272320] bg-[#111009] rounded-sm
                       px-4 py-3 pr-3 text-sm text-neutral-200 placeholder-neutral-700
                       focus:border-neutral-600 focus:outline-none
                       disabled:opacity-40 disabled:cursor-not-allowed
                       max-h-40 overflow-y-auto font-sans"
            style={{ minHeight: "48px" }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
            }}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={disabled || !value.trim()}
          className="flex-shrink-0 h-12 w-12 rounded-sm bg-amber-600 hover:bg-amber-500
                     disabled:bg-[#1a1814] disabled:cursor-not-allowed
                     flex items-center justify-center transition-colors"
          aria-label="Send"
        >
          {disabled ? (
            <Loader2 className="h-4 w-4 text-neutral-600 animate-spin" />
          ) : (
            <Send className="h-4 w-4 text-neutral-900" />
          )}
        </button>
      </div>

      <p className="text-center text-[9px] text-neutral-700 font-mono-brand tracking-widest uppercase mt-3">
        Multi-agent debate · GLM 5.1 · SEA e-commerce
      </p>
    </div>
  );
}
