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
  "Will SEA cross-border e-commerce tariff reforms boost Shopify merchants in SEA?",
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
    <div className="border-t border-gray-800 bg-gray-950 px-4 py-4">
      {/* Example questions */}
      {!disabled && value === "" && (
        <div className="flex flex-wrap gap-2 mb-3 justify-center">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => {
                setValue(q);
                textareaRef.current?.focus();
              }}
              className="text-xs px-3 py-1.5 rounded-full border border-gray-700 text-gray-400
                         hover:border-gray-500 hover:text-gray-200 transition-colors"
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
            className="w-full resize-none rounded-xl border border-gray-700 bg-gray-900
                       px-4 py-3 pr-12 text-sm text-gray-100 placeholder-gray-500
                       focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500
                       disabled:opacity-50 disabled:cursor-not-allowed
                       max-h-40 overflow-y-auto"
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
          className="flex-shrink-0 h-12 w-12 rounded-xl bg-indigo-600 hover:bg-indigo-500
                     disabled:bg-gray-800 disabled:cursor-not-allowed
                     flex items-center justify-center transition-colors"
          aria-label="Send"
        >
          {disabled ? (
            <Loader2 className="h-5 w-5 text-gray-400 animate-spin" />
          ) : (
            <Send className="h-5 w-5 text-white" />
          )}
        </button>
      </div>

      <p className="text-center text-xs text-gray-600 mt-2">
        Powered by GLM 5.1 · Multi-agent debate · SEA e-commerce forecasting
      </p>
    </div>
  );
}
