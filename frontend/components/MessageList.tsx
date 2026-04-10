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
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-5xl">🧠</div>
          <h2 className="text-xl font-semibold text-gray-200">CortexFlow</h2>
          <p className="text-gray-500 text-sm max-w-sm">
            Ask a forecasting question about SEA e-commerce. Two AI agents will
            debate the outcome and synthesize a final prediction.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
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
