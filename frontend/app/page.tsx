"use client";

import { useState, useCallback } from "react";
import type { Message } from "@/lib/types";
import MessageList from "@/components/MessageList";
import ChatInput from "@/components/ChatInput";

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleSubmit = useCallback((question: string) => {
    const userId = `user-${Date.now()}`;
    const assistantId = `assistant-${Date.now() + 1}`;

    // Add user message
    const userMsg: Message = {
      id: userId,
      role: "user",
      content: question,
    };

    // Add assistant placeholder — ForecastResponse will self-manage streaming
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: question, // passed to ForecastResponse as the question to forecast
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-gray-950">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
            CF
          </div>
          <div>
            <h1 className="text-sm font-semibold text-gray-100">CortexFlow</h1>
            <p className="text-xs text-gray-500">Agentic Forecasting · SEA E-Commerce</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded-full bg-indigo-950 border border-indigo-800 text-indigo-300">
            Powered by GLM 5.1
          </span>
          <span className="text-xs px-2 py-1 rounded-full bg-gray-900 border border-gray-700 text-gray-400">
            Bull 🐂 vs Bear 🐻
          </span>
        </div>
      </header>

      {/* Messages */}
      <MessageList messages={messages} onForecastComplete={() => setIsStreaming(false)} />

      {/* Input */}
      <ChatInput onSubmit={handleSubmit} disabled={isStreaming} />
    </div>
  );
}
