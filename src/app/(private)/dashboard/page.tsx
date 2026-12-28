"use client";

import { Dashboard } from "@/features/dashboard/dashboard";

export default function Page() {
  return (
    <main className="w-full min-h-[calc(100vh-64px)] bg-[radial-gradient(circle_at_top_left,rgba(212,240,255,0.95),rgba(232,235,255,0.95)_42%,rgba(223,247,246,0.9)_100%)] h-full">
      <Dashboard />
    </main>
  );
}
