"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  Hourglass,
  Loader2,
  Mail,
  Newspaper,
  Send,
} from "lucide-react";
import { PriorityBadge } from "@/components/PriorityBadge";
import { useStandByMe } from "@/context/StandByMeContext";
import {
  formatDateShort,
  formatItalianDate,
  formatTimeShort,
  resolveContact,
} from "@/lib/data";

export default function DailyBriefingPage() {
  const router = useRouter();
  const {
    emails,
    tasks,
    contacts,
    calendarEvents,
    settings,
    approveReply,
    postponeEmail,
    followUps,
    sentReminders,
    sendingReminderIds,
    sendReminder,
    confirmCalendarEvent,
    toggleTask,
    setSelectedEmailId,
  } = useStandByMe();

  const today = settings.demoToday;
  const owner = contacts.find((c) => c.id === settings.mailboxOwnerId);
  const firstName = owner?.name.split(" ")[0] ?? "Marco";

  const urgentEmails = emails.filter(
    (e) => e.ai.priority === "alta" && e.status === "da_gestire"
  );

  const openTasks = tasks
    .filter((t) => !t.done)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const allDeadlines = emails
    .filter((e) => e.status !== "gestita" && e.status !== "archiviata")
    .flatMap((e) =>
      e.ai.deadlines.map((d) => ({
        emailId: e.id,
        subject: e.subject,
        sender:
          resolveContact(e.fromId, e.from, contacts)?.company ??
          resolveContact(e.fromId, e.from, contacts)?.name ??
          e.from,
        date: d.date,
        description: d.description,
      }))
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const dueSoonCount = followUps.filter((f) => f.kind !== "reply_missing").length;
  void allDeadlines;
  const draftMeetings = calendarEvents.filter((ev) => ev.status === "draft");
  const newsletters = emails.filter((e) => e.ai.isNewsletter);

  // Card laterali collassabili (stato ricordato nel browser)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sbm-briefing-collapsed");
      if (saved) setCollapsed(JSON.parse(saved));
    } catch {
      // ignora
    }
  }, []);
  const toggleCard = (key: string) =>
    setCollapsed((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem("sbm-briefing-collapsed", JSON.stringify(next));
      } catch {
        // ignora
      }
      return next;
    });
  const cardToggle = (key: string, title: React.ReactNode) => (
    <button
      type="button"
      onClick={() => toggleCard(key)}
      aria-expanded={!collapsed[key]}
      className="flex min-w-0 items-center gap-1.5 text-left text-sm font-semibold text-[#0F172A] hover:text-[#4F46E5]"
    >
      <ChevronDown
        className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
          collapsed[key] ? "-rotate-90" : ""
        }`}
      />
      {title}
    </button>
  );

  const openEmailInPosta = (emailId: string) => {
    setSelectedEmailId(emailId);
    router.push("/posta");
  };

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:overflow-hidden">
      {/* Compact Header */}
      <header className="flex shrink-0 flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#0F172A]">
            Buongiorno {firstName}
          </h1>
          <p className="text-sm capitalize text-[#64748B]">
            {formatItalianDate(today)}
          </p>
        </div>
      </header>

      {/* 4 Interactive KPI Cards */}
      <section
        aria-label="Indicatori del giorno"
        className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Link
          href="/posta"
          className="group rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition hover:border-[#4F46E5]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Email Urgenti
            </span>
            <AlertCircle className="h-4 w-4 text-[#DC2626]" strokeWidth={1.75} />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <p className="font-mono-tech text-2xl font-bold text-[#0F172A]">
              {urgentEmails.length}
            </p>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#4F46E5] opacity-80 group-hover:opacity-100">
              Apri Posta <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        <Link
          href="/task"
          className="group rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition hover:border-[#4F46E5]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Scadenze da seguire
            </span>
            <Clock className="h-4 w-4 text-[#EA580C]" strokeWidth={1.75} />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <p className="font-mono-tech text-2xl font-bold text-[#0F172A]">
              {dueSoonCount}
            </p>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#4F46E5] opacity-80 group-hover:opacity-100">
              Vedi Task <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        <Link
          href="/calendario"
          className="group rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition hover:border-[#4F46E5]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Meeting in bozza
            </span>
            <Calendar className="h-4 w-4 text-[#4F46E5]" strokeWidth={1.75} />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <p className="font-mono-tech text-2xl font-bold text-[#0F172A]">
              {draftMeetings.length}
            </p>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#4F46E5] opacity-80 group-hover:opacity-100">
              Calendario <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>

        <Link
          href="/posta"
          className="group rounded-xl border border-[#E2E8F0] bg-white p-3.5 transition hover:border-[#4F46E5]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748B]">
              Newsletter Digest
            </span>
            <Newspaper className="h-4 w-4 text-[#14B8A6]" strokeWidth={1.75} />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <p className="font-mono-tech text-2xl font-bold text-[#0F172A]">
              {newsletters.length}
            </p>
            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#4F46E5] opacity-80 group-hover:opacity-100">
              Archivio <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </Link>
      </section>

      {/* Main Single-Screen Workspace Grid */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
        {/* Left Column: Urgent Emails with internal scroll */}
        <section className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:col-span-7 lg:min-h-0">
          <div className="flex shrink-0 items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Richiedono attenzione ora
              </h2>
              <span className="font-mono-tech rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                {urgentEmails.length}
              </span>
            </div>
            <Link
              href="/posta"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
            >
              Tutte le email <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="max-h-[380px] flex-1 space-y-2.5 overflow-y-auto p-4 lg:max-h-none">
            {urgentEmails.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="h-8 w-8 text-[#16A34A]" />
                <p className="mt-2 text-sm font-medium text-[#0F172A]">
                  Tutto in ordine
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Nessuna email urgente in attesa di risposta.
                </p>
              </div>
            ) : (
              urgentEmails.map((em) => {
                const sender = resolveContact(em.fromId, em.from, contacts);
                return (
                  <article
                    key={em.id}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3.5 transition hover:border-slate-300"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PriorityBadge priority={em.ai.priority} />
                          <span className="text-xs font-semibold text-[#0F172A]">
                            {sender?.name ?? em.from}
                          </span>
                          {sender?.tier === "vip" && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              <Crown className="h-2.5 w-2.5" /> VIP
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 truncate text-sm font-semibold text-[#0F172A]">
                          {em.subject}
                        </h3>
                      </div>
                      <span className="font-mono-tech shrink-0 text-[11px] text-[#64748B]">
                        {formatTimeShort(em.date)}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                      {em.ai.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {em.ai.suggestedReply && (
                        <button
                          type="button"
                          onClick={() =>
                            approveReply(em.id, em.ai.suggestedReply!)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#3730A3]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approva e invia
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEmailInPosta(em.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] transition hover:bg-slate-50"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Apri dettaglio
                      </button>
                      <button
                        type="button"
                        onClick={() => postponeEmail(em.id)}
                        className="ml-auto text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                      >
                        Posticipa
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: Deadlines/Tasks + Meetings/Digest with internal scroll */}
        <div className="flex flex-col gap-4 lg:col-span-5 lg:min-h-0">
          {/* Solleciti e risposte mancanti */}
          <section className={`flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:min-h-0 ${collapsed.followups ? "lg:flex-none" : "lg:max-h-[45%]"}`}>
            <div className={`flex shrink-0 items-center justify-between px-4 py-3 ${collapsed.followups ? "" : "border-b border-[#E2E8F0]"}`}>
              <h2>
                {cardToggle(
                  "followups",
                  <>
                    <Hourglass className="h-4 w-4 text-[#EA580C]" />
                    Solleciti e risposte mancanti ({followUps.length})
                  </>
                )}
              </h2>
              <Link
                href="/impostazioni"
                className="text-[11px] font-medium text-[#64748B] hover:text-[#4F46E5]"
              >
                {settings.autonomy.autoSendReminders ? "Automatici: attivi" : "Automatici: disattivi"}
              </Link>
            </div>
            <div className={`max-h-[260px] divide-y divide-[#E2E8F0] overflow-y-auto px-4 lg:max-h-none ${collapsed.followups ? "hidden" : ""}`}>
              {followUps.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#64748B]">
                  Nessuna scadenza superata e nessuna risposta in sospeso.
                </p>
              ) : (
                followUps.map((f) => {
                  const sent = sentReminders[f.id];
                  const sending = sendingReminderIds.includes(f.id);
                  const isReply = f.kind === "reply_missing";
                  return (
                    <div key={f.id} className="py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => f.emailId && openEmailInPosta(f.emailId)}
                          className="min-w-0 text-left"
                        >
                          <p className="flex items-center gap-1.5 text-xs font-medium text-[#0F172A] hover:text-[#4F46E5]">
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                f.severity === "critical" ? "bg-[#DC2626]" : "bg-amber-500"
                              }`}
                            />
                            <span className="truncate">
                              {isReply ? "Risposta mancante: " : ""}
                              {f.title}
                            </span>
                          </p>
                          <p
                            className={`mt-0.5 text-[11px] ${
                              f.severity === "critical" ? "text-[#DC2626]" : "text-[#64748B]"
                            }`}
                          >
                            {f.detail}
                          </p>
                          {f.reminderCount > 0 && f.lastReminderAt && (
                            <p className="mt-0.5 text-[10px] text-[#64748B]">
                              Sollecitato {f.reminderCount}× · ultimo {formatDateShort(f.lastReminderAt)}{" "}
                              {formatTimeShort(f.lastReminderAt)}
                            </p>
                          )}
                        </button>
                        {isReply ? (
                          <button
                            type="button"
                            onClick={() => f.emailId && openEmailInPosta(f.emailId)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#4F46E5] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#3730A3]"
                          >
                            <Mail className="h-3 w-3" /> Rispondi
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => sendReminder(f.id)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-red-100 disabled:opacity-60"
                          >
                            {sending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                            Sollecita {f.recipientName.split(" ")[0]}
                          </button>
                        )}
                      </div>
                      {sent && (
                        <div className="mt-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[11px] text-[#0F172A]">
                          <p className="whitespace-pre-line">{sent.message}</p>
                          <p className="mt-1 text-[10px] text-[#64748B]">
                            Inviato (simulato) a {f.recipientName} · {sent.source}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Deadlines & Tasks */}
          <section className={`flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:min-h-0 ${collapsed.tasks ? "lg:flex-none" : "flex-1"}`}>
            <div className={`flex shrink-0 items-center justify-between px-4 py-3 ${collapsed.tasks ? "" : "border-b border-[#E2E8F0]"}`}>
              <h2>{cardToggle("tasks", <>Scadenze e Task aperti ({openTasks.length})</>)}</h2>
              <Link
                href="/task"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
              >
                Gestisci <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className={`max-h-[220px] flex-1 divide-y divide-[#E2E8F0] overflow-y-auto px-4 lg:max-h-none ${collapsed.tasks ? "hidden" : ""}`}>
              {openTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <label className="flex min-w-0 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => toggleTask(task.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-[#4F46E5]"
                    />
                    <span className="truncate text-xs font-medium text-[#0F172A]">
                      {task.title}
                    </span>
                  </label>
                  <span className="font-mono-tech shrink-0 text-[11px] text-[#64748B]">
                    {formatDateShort(task.dueDate)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Draft Meetings & Newsletter */}
          <section className={`flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:min-h-0 ${collapsed.meetings ? "lg:flex-none" : "flex-1"}`}>
            <div className={`flex shrink-0 items-center justify-between px-4 py-3 ${collapsed.meetings ? "" : "border-b border-[#E2E8F0]"}`}>
              <h2>{cardToggle("meetings", <>Meeting da confermare ({draftMeetings.length})</>)}</h2>
              <Link
                href="/calendario"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline"
              >
                Calendario <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className={`max-h-[200px] flex-1 space-y-2 overflow-y-auto p-3.5 lg:max-h-none ${collapsed.meetings ? "hidden" : ""}`}>
              {draftMeetings.length === 0 ? (
                <p className="py-3 text-center text-xs text-[#64748B]">
                  Nessuna bozza meeting in attesa.
                </p>
              ) : (
                draftMeetings.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {ev.title}
                      </p>
                      <p className="font-mono-tech text-[11px] text-[#4F46E5]">
                        {formatDateShort(ev.start)} · {formatTimeShort(ev.start)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => confirmCalendarEvent(ev.id)}
                      className="shrink-0 rounded-md bg-[#4F46E5] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#3730A3]"
                    >
                      Conferma
                    </button>
                  </div>
                ))
              )}

              {newsletters.length > 0 && (
                <div className="border-t border-[#E2E8F0] pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Digest Newsletter ({newsletters.length})
                    </span>
                    <Link
                      href="/posta"
                      className="text-[11px] font-medium text-[#4F46E5] hover:underline"
                    >
                      Leggi
                    </Link>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {newsletters.map((nl) => (
                      <button
                        key={nl.id}
                        type="button"
                        onClick={() => openEmailInPosta(nl.id)}
                        className="block w-full truncate text-left text-xs text-[#64748B] hover:text-[#0F172A]"
                      >
                        • {nl.subject}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
