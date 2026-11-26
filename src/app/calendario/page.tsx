"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Link2,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useStandByMe } from "@/context/StandByMeContext";
import { formatDateShort, formatTimeShort } from "@/lib/data";

const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getMonthGrid(year: number, monthIndex: number): Date[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDay = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const startDate = new Date(year, monthIndex, 1 - startDay);
  const cells: Date[] = [];
  for (let i = 0; i < 42; i += 1) {
    cells.push(
      new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + i
      )
    );
  }
  return cells;
}

function getWeekDays(anchorIso: string): Date[] {
  const anchor = new Date(`${anchorIso}T00:00:00`);
  const dayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - dayOffset
  );
  return Array.from({ length: 7 }, (_, i) => {
    return new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
  });
}

export default function CalendarioPage() {
  const router = useRouter();
  const {
    calendarEvents,
    tasks,
    settings,
    selectedCalendarDate,
    setSelectedCalendarDate,
    confirmCalendarEvent,
    discardCalendarEvent,
    addCalendarEvent,
    deleteCalendarEvent,
    addTask,
    toggleTask,
    deleteTask,
    toggleGoogleCalendar,
    syncGoogleCalendar,
    setSelectedEmailId,
  } = useStandByMe();

  const today = settings.demoToday;
  const activeDate = selectedCalendarDate ?? today;

  const [viewMode, setViewMode] = useState<"month" | "week">("month");
  const [cursorYear, setCursorYear] = useState(2026);
  const [cursorMonth, setCursorMonth] = useState(10); // November = 10

  // CRUD forms
  const [showAddForm, setShowAddForm] = useState<"event" | "task" | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("10:00");
  const [newDuration, setNewDuration] = useState(30);
  const [newLocation, setNewLocation] = useState("Google Meet");

  // Google Calendar OAuth dialog
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleAccountInput, setGoogleAccountInput] = useState(
    "marco.bianchi@draftpunk.it"
  );

  const googleConnected = Boolean(settings.googleCalendar?.connected);

  const monthCells = useMemo(
    () => getMonthGrid(cursorYear, cursorMonth),
    [cursorYear, cursorMonth]
  );

  const weekCells = useMemo(() => getWeekDays(activeDate), [activeDate]);

  const visibleEvents = useMemo(
    () => calendarEvents.filter((ev) => ev.status !== "discarded"),
    [calendarEvents]
  );

  const pendingDrafts = useMemo(
    () => calendarEvents.filter((ev) => ev.status === "draft"),
    [calendarEvents]
  );

  const selectedDayEvents = useMemo(
    () =>
      visibleEvents
        .filter((ev) => ev.start.startsWith(activeDate))
        .sort((a, b) => a.start.localeCompare(b.start)),
    [visibleEvents, activeDate]
  );

  const selectedDayTasks = useMemo(
    () => tasks.filter((t) => t.dueDate === activeDate),
    [tasks, activeDate]
  );

  const monthLabel = new Intl.DateTimeFormat("it-IT", {
    month: "long",
    year: "numeric",
  }).format(new Date(cursorYear, cursorMonth, 1));

  const shiftMonth = (delta: number) => {
    const next = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(next.getFullYear());
    setCursorMonth(next.getMonth());
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    if (showAddForm === "event") {
      addCalendarEvent({
        title: newTitle.trim(),
        start: `${activeDate}T${newTime}:00`,
        durationMinutes: newDuration,
        participants: ["Marco Bianchi"],
        status: "confirmed",
        location: newLocation.trim() || "Da definire",
      });
    } else if (showAddForm === "task") {
      addTask({
        emailId: "",
        title: newTitle.trim(),
        ownerId: settings.mailboxOwnerId,
        dueDate: activeDate,
        priority: "media",
        done: false,
      });
    }

    setNewTitle("");
    setShowAddForm(null);
  };

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:overflow-hidden">
      {/* Header */}
      <header className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#0F172A]">
            Calendario
          </h1>
          <p className="text-xs text-[#64748B]">
            Eventi confermati, bozze invito AI e task in scadenza
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Google Calendar Integration Button */}
          {googleConnected ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs">
              <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
              <span className="font-medium text-teal-900">
                Google Calendar collegato
              </span>
              <button
                type="button"
                onClick={syncGoogleCalendar}
                title="Sincronizza ora"
                className="ml-1 rounded p-0.5 text-teal-700 hover:bg-teal-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toggleGoogleCalendar()}
                className="ml-1 text-[11px] font-medium text-[#64748B] hover:text-[#DC2626]"
              >
                Scollega
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#4F46E5] bg-white px-3 py-1.5 text-xs font-medium text-[#4F46E5] transition hover:bg-indigo-50"
            >
              <Link2 className="h-3.5 w-3.5" />
              Collega Google Calendar
            </button>
          )}

          {/* Month / Week Toggle */}
          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-md px-2.5 py-1 transition ${
                viewMode === "month"
                  ? "bg-[#4F46E5] text-white"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Mese
            </button>
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`rounded-md px-2.5 py-1 transition ${
                viewMode === "week"
                  ? "bg-[#4F46E5] text-white"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Settimana
            </button>
          </div>
        </div>
      </header>

      {/* Main Split: Calendar Grid + Selected Day CRUD Panel */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
        {/* Calendar Grid */}
        <section className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:col-span-8 lg:min-h-0">
          {/* Grid Navigation */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
            <h2 className="text-sm font-semibold capitalize text-[#0F172A]">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCalendarDate(today);
                  setCursorYear(2026);
                  setCursorMonth(10);
                }}
                className="rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Oggi
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mese precedente"
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Mese successivo"
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid shrink-0 grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            {WEEKDAY_LABELS.map((d) => (
              <div
                key={d}
                className="py-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-[#64748B]"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Cells */}
          {viewMode === "month" ? (
            <div className="grid flex-1 grid-cols-7 grid-rows-6 divide-x divide-y divide-[#E2E8F0] overflow-y-auto">
              {monthCells.map((cellDate) => {
                const iso = toIsoDate(cellDate);
                const isCurrentMonth = cellDate.getMonth() === cursorMonth;
                const isToday = iso === today;
                const isSelected = iso === activeDate;
                const dayEvents = visibleEvents.filter((ev) =>
                  ev.start.startsWith(iso)
                );
                const dayTasks = tasks.filter((t) => t.dueDate === iso);

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedCalendarDate(iso)}
                    className={`flex min-h-[76px] flex-col items-stretch p-1.5 text-left transition ${
                      isSelected
                        ? "bg-indigo-50/70"
                        : isCurrentMonth
                          ? "bg-white hover:bg-slate-50"
                          : "bg-slate-50/50 text-[#64748B]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono-tech inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                          isToday
                            ? "bg-[#4F46E5] text-white"
                            : isSelected
                              ? "text-[#4F46E5]"
                              : "text-[#0F172A]"
                        }`}
                      >
                        {cellDate.getDate()}
                      </span>
                      {dayTasks.length > 0 && (
                        <span className="font-mono-tech rounded bg-teal-50 px-1 text-[9px] font-semibold text-teal-700">
                          {dayTasks.length}T
                        </span>
                      )}
                    </div>

                    <div className="mt-1 space-y-0.5 overflow-hidden">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`truncate rounded px-1 py-0.5 text-[10px] font-medium ${
                            ev.status === "draft"
                              ? "border border-dashed border-[#4F46E5] bg-indigo-50 text-[#4F46E5]"
                              : "bg-[#4F46E5]/10 text-[#0F172A]"
                          }`}
                        >
                          {formatTimeShort(ev.start)} {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] font-medium text-[#64748B]">
                          +{dayEvents.length - 2} altri
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid flex-1 grid-cols-7 divide-x divide-[#E2E8F0] overflow-y-auto">
              {weekCells.map((cellDate) => {
                const iso = toIsoDate(cellDate);
                const isToday = iso === today;
                const isSelected = iso === activeDate;
                const dayEvents = visibleEvents
                  .filter((ev) => ev.start.startsWith(iso))
                  .sort((a, b) => a.start.localeCompare(b.start));
                const dayTasks = tasks.filter((t) => t.dueDate === iso);

                return (
                  <div
                    key={iso}
                    onClick={() => setSelectedCalendarDate(iso)}
                    className={`flex cursor-pointer flex-col p-2 transition ${
                      isSelected ? "bg-indigo-50/40" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className={`font-mono-tech inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isToday
                            ? "bg-[#4F46E5] text-white"
                            : "text-[#0F172A]"
                        }`}
                      >
                        {cellDate.getDate()}
                      </span>
                      {dayTasks.length > 0 && (
                        <span className="font-mono-tech text-[10px] font-semibold text-teal-700">
                          {dayTasks.length} task
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`rounded-md p-1.5 text-[11px] ${
                            ev.status === "draft"
                              ? "border border-dashed border-[#4F46E5] bg-indigo-50 text-[#4F46E5]"
                              : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
                          }`}
                        >
                          <p className="font-mono-tech text-[10px] font-semibold">
                            {formatTimeShort(ev.start)}
                          </p>
                          <p className="truncate font-medium">{ev.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Day Detail & CRUD Panel */}
        <aside className="flex flex-col gap-3 overflow-y-auto lg:col-span-4">
          {/* Selected Day Box */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  {formatDateShort(activeDate)}
                  {activeDate === today ? " · Oggi" : ""}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {selectedDayEvents.length} eventi · {selectedDayTasks.length} task
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setShowAddForm(showAddForm === "event" ? null : "event")
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#3730A3]"
                >
                  <Plus className="h-3.5 w-3.5" /> Evento
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShowAddForm(showAddForm === "task" ? null : "task")
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Task
                </button>
              </div>
            </div>

            {/* Quick Add Form */}
            {showAddForm && (
              <form
                onSubmit={handleCreateItem}
                className="mt-3 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <p className="text-xs font-semibold text-[#0F172A]">
                  {showAddForm === "event" ? "Nuovo evento" : "Nuovo task"} per{" "}
                  {formatDateShort(activeDate)}
                </p>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    showAddForm === "event"
                      ? "Titolo meeting..."
                      : "Titolo task..."
                  }
                  className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs focus:border-[#4F46E5] focus:outline-none"
                />
                {showAddForm === "event" && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs"
                    />
                    <input
                      type="number"
                      min={15}
                      step={15}
                      value={newDuration}
                      onChange={(e) => setNewDuration(Number(e.target.value))}
                      className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs"
                      title="Durata in minuti"
                    />
                    <input
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="Luogo o link..."
                      className="col-span-2 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs"
                    />
                  </div>
                )}
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(null)}
                    className="rounded-md px-2.5 py-1 text-xs text-[#64748B] hover:text-[#0F172A]"
                  >
                    Annulla
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-[#4F46E5] px-3 py-1 text-xs font-medium text-white hover:bg-[#3730A3]"
                  >
                    Salva
                  </button>
                </div>
              </form>
            )}

            {/* Events for selected day */}
            <div className="mt-3 space-y-2">
              {selectedDayEvents.length === 0 && selectedDayTasks.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#64748B]">
                  Nessun impegno per questa data.
                </p>
              ) : (
                <>
                  {selectedDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`rounded-lg border p-3 ${
                        ev.status === "draft"
                          ? "border-dashed border-indigo-300 bg-indigo-50/40"
                          : "border-[#E2E8F0] bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            {ev.title}
                          </p>
                          <p className="font-mono-tech mt-0.5 flex items-center gap-1 text-[11px] text-[#4F46E5]">
                            <Clock className="h-3 w-3" />
                            {formatTimeShort(ev.start)} ({ev.durationMinutes}m)
                          </p>
                          {ev.location && (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#64748B]">
                              <MapPin className="h-3 w-3" />
                              {ev.location}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCalendarEvent(ev.id)}
                          aria-label="Elimina evento"
                          className="rounded p-1 text-[#64748B] hover:bg-white hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {ev.status === "draft" && (
                        <div className="mt-2 flex items-center gap-1.5 border-t border-indigo-200/60 pt-2">
                          <button
                            type="button"
                            onClick={() => confirmCalendarEvent(ev.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#4F46E5] px-2 py-1 text-[11px] font-medium text-white"
                          >
                            <Check className="h-3 w-3" /> Conferma
                          </button>
                          <button
                            type="button"
                            onClick={() => discardCalendarEvent(ev.id)}
                            className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] text-[#64748B]"
                          >
                            <X className="h-3 w-3" /> Scarta
                          </button>
                          {ev.emailId && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEmailId(ev.emailId!);
                                router.push("/posta");
                              }}
                              className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-[#4F46E5] hover:underline"
                            >
                              <Mail className="h-3 w-3" /> Email
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}

                  {selectedDayTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white p-2.5"
                    >
                      <label className="flex min-w-0 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() => toggleTask(t.id)}
                          className="accent-[#4F46E5]"
                        />
                        <span
                          className={`truncate text-xs font-medium ${
                            t.done ? "line-through text-[#64748B]" : "text-[#0F172A]"
                          }`}
                        >
                          {t.title}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteTask(t.id)}
                        aria-label="Elimina task"
                        className="rounded p-1 text-[#64748B] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </section>

          {/* Pending AI Drafts Summary */}
          {pendingDrafts.length > 0 && (
            <section className="rounded-xl border border-dashed border-[#4F46E5] bg-indigo-50/40 p-4">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" />
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Bozze AI da confermare ({pendingDrafts.length})
                </h3>
              </div>
              <div className="mt-2.5 space-y-2">
                {pendingDrafts.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCalendarDate(ev.start.slice(0, 10))
                      }
                      className="min-w-0 text-left"
                    >
                      <p className="truncate text-xs font-medium text-[#0F172A]">
                        {ev.title}
                      </p>
                      <p className="font-mono-tech text-[11px] text-[#4F46E5]">
                        {formatDateShort(ev.start)} · {formatTimeShort(ev.start)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmCalendarEvent(ev.id)}
                      className="shrink-0 rounded-md bg-[#4F46E5] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#3730A3]"
                    >
                      Conferma
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Google Calendar OAuth Ready Modal */}
      {showGoogleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setShowGoogleModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Collega Google Calendar"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-[#4F46E5]" />
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Collega Google Calendar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
              Sincronizza in tempo reale gli eventi confermati e le disponibilità
              con il tuo account Google Workspace (flusso OAuth 2.0 predisposto).
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                toggleGoogleCalendar(googleAccountInput.trim());
                setShowGoogleModal(false);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[#0F172A]">
                  Account Google
                </label>
                <input
                  type="email"
                  required
                  value={googleAccountInput}
                  onChange={(e) => setGoogleAccountInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                <p className="flex items-center gap-1.5 font-medium text-[#0F172A]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#14B8A6]" />
                  Permessi richiesti
                </p>
                <p className="mt-1">
                  Lettura e scrittura eventi su calendario primario (scope{" "}
                  <code className="font-mono-tech">calendar.events</code>).
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3]"
                >
                  Autorizza e collega
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
