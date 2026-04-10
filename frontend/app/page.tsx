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

    const userMsg: Message = {
      id: userId,
      role: "user",
      content: question,
    };

    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: question,
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-[#0c0b09]">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-[#1e1c18] px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          {/* Brand mark — stacked amber bars */}
          <div className="flex items-end gap-[3px] pb-0.5">
            <div className="w-[3px] h-4 bg-amber-500 rounded-sm" />
            <div className="w-[3px] h-6 bg-amber-500 rounded-sm" />
            <div className="w-[3px] h-3 bg-amber-500/50 rounded-sm" />
          </div>
          <div>
            <h1 className="font-serif text-[15px] font-semibold text-neutral-100 leading-none tracking-tight">
              CortexFlow
            </h1>
            <p className="text-[9px] text-neutral-600 mt-0.5 tracking-[0.15em] uppercase font-mono-brand">
              SEA Market Intelligence
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2.5 py-1 rounded border border-amber-900/60 text-amber-600/80 bg-amber-950/20 font-mono-brand tracking-wider">
            GLM 5.1
          </span>
          <span className="text-[10px] px-2.5 py-1 rounded border border-[#272320] text-neutral-600 font-mono-brand">
            Bull · Bear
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
