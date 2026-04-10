"use client";

import { useState } from "react";
import type { Language } from "../lib/types";

const LANGUAGES: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "ms", label: "Bahasa Melayu" },
  { value: "id", label: "Bahasa Indonesia" },
  { value: "th", label: "ภาษาไทย" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "zh", label: "中文" },
];

const EXAMPLE_QUERIES = [
  "I'm a batik seller on Shopee Malaysia with RM50,000 budget. Should I expand to Indonesia, Thailand, or both?",
  "I run a Singapore F&B startup. Should I partner with GrabFood, Foodpanda, or both for SEA expansion?",
  "I'm an indie developer with $10,000. Should I launch my app in Indonesia, Vietnam, or Philippines first?",
];

interface Props {
  onSubmit: (query: string, language: Language) => void;
  isLoading: boolean;
}

export default function InputPanel({ onSubmit, isLoading }: Props) {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<Language>("en");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 10) {
      onSubmit(query.trim(), language);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="relative">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Describe your business decision..."
          rows={4}
          className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 resize-none text-base"
          disabled={isLoading}
        />
      </div>

      <div className="flex items-center gap-3">
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          disabled={isLoading}
        >
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={isLoading || query.trim().length < 10}
          className="flex-1 bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-2.5 px-6 rounded-lg transition-all text-sm"
        >
          Fork the Future
        </button>
      </div>

      {/* Example queries */}
      <div className="pt-2">
        <p className="text-xs text-gray-500 mb-2">Try an example:</p>
        <div className="flex flex-col gap-2">
          {EXAMPLE_QUERIES.map((eq, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setQuery(eq)}
              className="text-left text-xs text-gray-400 hover:text-violet-400 transition-colors truncate"
            >
              &ldquo;{eq}&rdquo;
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
