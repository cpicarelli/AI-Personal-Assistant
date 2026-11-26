"use client";

import React from "react";
import Link from "next/link";
import { Play, RotateCcw, Settings, Sparkles } from "lucide-react";
import { AiSidePanel } from "@/components/AiSidePanel";
import { Sidebar } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ToastContainer } from "@/components/ToastContainer";
import { useStandByMe } from "@/context/StandByMeContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { setIsChatOpen, resetDemo, isHydrated } = useStandByMe();

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden pb-16 lg:pb-0">
        {/* Top bar mobile/tablet */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
              <Play className="h-3.5 w-3.5 fill-current" />
            </div>
            <span className="text-sm font-semibold text-[#0F172A]">
              Mailgic
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle variant="compact" />
            <button
              type="button"
              onClick={resetDemo}
              title="Reset Demo"
              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" />
              AI
            </button>
            <Link
              href="/impostazioni"
              aria-label="Impostazioni"
              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B]"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto h-full w-full max-w-6xl">
            {!isHydrated ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-8 w-56 rounded-lg bg-slate-200" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-20 rounded-xl bg-slate-200" />
                  ))}
                </div>
                <div className="h-64 rounded-xl bg-slate-200" />
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      <AiSidePanel />
      <ToastContainer />
    </div>
  );
}
