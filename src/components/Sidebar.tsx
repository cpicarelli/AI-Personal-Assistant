"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  CheckSquare,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useStandByMe } from "@/context/StandByMeContext";
import { ThemeToggle } from "@/components/ThemeToggle";

const MAIN_NAV_ITEMS = [
  { href: "/", label: "Daily Briefing", shortLabel: "Briefing", icon: LayoutDashboard },
  { href: "/posta", label: "Posta", shortLabel: "Posta", icon: Inbox },
  { href: "/task", label: "Task e Checklist", shortLabel: "Task", icon: CheckSquare },
  { href: "/calendario", label: "Calendario", shortLabel: "Calendario", icon: Calendar },
];

export function Sidebar() {
  const pathname = usePathname();
  const {
    emails,
    tasks,
    calendarEvents,
    settings,
    isChatOpen,
    setIsChatOpen,
    resetDemo,
  } = useStandByMe();

  const urgentPending = emails.filter(
    (e) => e.ai.priority === "alta" && e.status === "da_gestire"
  ).length;
  const openTasks = tasks.filter((t) => !t.done).length;
  const draftMeetings = calendarEvents.filter((ev) => ev.status === "draft").length;

  const isExtendedAutonomy =
    settings.autonomy.autoSendReply || settings.autonomy.autoAddCalendar;

  const getBadge = (href: string) => {
    if (href === "/posta" && urgentPending > 0) return urgentPending;
    if (href === "/task" && openTasks > 0) return openTasks;
    if (href === "/calendario" && draftMeetings > 0) return draftMeetings;
    return null;
  };

  const settingsActive = pathname === "/impostazioni";

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E2E8F0] lg:bg-white">
        <div className="flex h-14 items-center justify-between border-b border-[#E2E8F0] px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
              <Play className="h-4 w-4 fill-current" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wider text-[#4F46E5]">
                DRAFT PUNK
              </div>
              <div className="text-sm font-semibold leading-tight text-[#0F172A]">
                Mailgic
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navigazione principale">
          {MAIN_NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            const badge = getBadge(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-50 text-[#4F46E5]"
                    : "text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                  {item.label}
                </span>
                {badge !== null && (
                  <span
                    className={`font-mono-tech rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active
                        ? "bg-[#4F46E5] text-white"
                        : "bg-slate-100 text-[#0F172A]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom-aligned Controls & Settings */}
        <div className="space-y-2 border-t border-[#E2E8F0] p-3">
          <ThemeToggle variant="full" />

          <button
            type="button"
            onClick={() => setIsChatOpen((prev) => !prev)}
            className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition ${
              isChatOpen
                ? "border-teal-200 bg-teal-50/70 text-[#0F172A]"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" strokeWidth={1.75} />
              Assistente AI
            </span>
            <kbd className="font-mono-tech rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] text-[#64748B]">
              /
            </kbd>
          </button>

          <Link
            href="/impostazioni"
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
              settingsActive
                ? "bg-indigo-50 text-[#4F46E5]"
                : "text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4" strokeWidth={1.75} />
              Impostazioni
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                isExtendedAutonomy
                  ? "bg-amber-100 text-amber-800"
                  : "bg-teal-100 text-teal-800"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {isExtendedAutonomy ? "Estesa" : "Conferma"}
            </span>
          </Link>

          <button
            type="button"
            onClick={resetDemo}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] transition hover:bg-slate-50 hover:text-[#0F172A]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Reset Demo
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigazione mobile"
        className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[#E2E8F0] bg-white px-1 py-1.5 lg:hidden"
      >
        {MAIN_NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          const badge = getBadge(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium ${
                active ? "text-[#4F46E5]" : "text-[#64748B]"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.6} />
              <span>{item.shortLabel}</span>
              {badge !== null && (
                <span className="font-mono-tech absolute right-1 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-bold text-white">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium text-[#14B8A6]"
        >
          <MessageSquare className="h-5 w-5" strokeWidth={1.6} />
          <span>AI</span>
        </button>
      </nav>
    </>
  );
}
