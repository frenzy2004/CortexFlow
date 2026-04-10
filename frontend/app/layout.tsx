import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CortexFlow — Agentic Forecasting",
  description: "Multi-agent SEA e-commerce forecasting powered by GLM 5.1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        {children}
      </body>
    </html>
  );
}
