"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Crown,
  FolderCog,
  Paperclip,
  Pencil,
  Plus,
  Loader2,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { PriorityBadge } from "@/components/PriorityBadge";
import { EmailBody } from "@/components/EmailBody";
import { useStandByMe } from "@/context/StandByMeContext";
import { formatDateShort, formatTimeShort, resolveContact } from "@/lib/data";
import {
  SPAM_SECTION,
  TRASH_RETENTION_DAYS,
  TRASH_SECTION,
  isInTrash,
  trashExpiresAt,
  userFolders,
} from "@/lib/mailbox";
import type { ReplyTone } from "@/types";

export default function PostaPage() {
  const {
    emails,
    contacts,
    tasks,
    calendarEvents,
    settings,
    selectedEmailId,
    setSelectedEmailId,
    approveReply,
    regenerateReply,
    postponeEmail,
    markNotSpam,
    markAsSpam,
    analyzingIds,
    analyzeEmail,
    acceptSuggestedTasks,
    scanForSpam,
    trashEmails,
    moveToTrash,
    restoreFromTrash,
    deleteForever,
    emptyTrash,
    moveEmailToFolder,
    simulateIncomingEmail,
    createFolder,
    renameFolder,
    deleteFolder,
    confirmCalendarEvent,
    toggleTask,
  } = useStandByMe();

  const [activeFolder, setActiveFolder] = useState<string>("Tutte");
  const [searchQuery, setSearchQuery] = useState("");
  const [tone, setTone] = useState<ReplyTone>("formale");
  const [draftText, setDraftText] = useState("");

  // Custom groupings management
  const [showGroupManager, setShowGroupManager] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [editingGroup, setEditingGroup] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");

  // Presentation live email simulation
  const [simIntervalSec, setSimIntervalSec] = useState<0 | 15 | 30>(0);

  const customFolders = userFolders(settings.folders);
  const folders = ["Tutte", ...customFolders];
  const inboxEmails = useMemo(() => emails.filter((e) => !e.ai.isSpam), [emails]);
  const spamEmails = useMemo(() => emails.filter((e) => e.ai.isSpam), [emails]);
  const isSpamView = activeFolder === SPAM_SECTION;
  const isTrashView = activeFolder === TRASH_SECTION;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        simulateIncomingEmail();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [simulateIncomingEmail]);

  useEffect(() => {
    if (simIntervalSec === 0) return;
    const timer = setInterval(() => {
      simulateIncomingEmail();
    }, simIntervalSec * 1000);
    return () => clearInterval(timer);
  }, [simIntervalSec, simulateIncomingEmail]);

  const filteredEmails = useMemo(() => {
    const pool = isTrashView ? trashEmails : isSpamView ? spamEmails : inboxEmails;
    return pool.filter((e) => {
      const folderMatch =
        isTrashView ||
        isSpamView ||
        activeFolder === "Tutte" ||
        e.ai.folder === activeFolder;
      const q = searchQuery.toLowerCase().trim();
      const searchMatch =
        !q ||
        e.subject.toLowerCase().includes(q) ||
        e.from.toLowerCase().includes(q) ||
        e.body.toLowerCase().includes(q);
      return folderMatch && searchMatch;
    });
  }, [inboxEmails, spamEmails, trashEmails, isSpamView, isTrashView, activeFolder, searchQuery]);

  const selectedEmail = useMemo(() => {
    return (
      filteredEmails.find((e) => e.id === selectedEmailId) ??
      filteredEmails[0] ??
      null
    );
  }, [selectedEmailId, filteredEmails]);

  const selectedInTrash = selectedEmail ? isInTrash(selectedEmail) : false;
  const selectedExpiry = selectedEmail ? trashExpiresAt(selectedEmail) : null;

  useEffect(() => {
    if (selectedEmail?.ai.suggestedReply) {
      setDraftText(selectedEmail.ai.suggestedReply);
    } else {
      setDraftText("");
    }
  }, [selectedEmail?.id, selectedEmail?.ai.suggestedReply]);

  const senderContact = selectedEmail
    ? resolveContact(selectedEmail.fromId, selectedEmail.from, contacts)
    : null;

  const linkedTasks = selectedEmail
    ? tasks.filter((t) => selectedEmail.ai.taskIds.includes(t.id))
    : [];

  const linkedCalEvent = selectedEmail
    ? calendarEvents.find((ev) => ev.emailId === selectedEmail.id)
    : null;

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    createFolder(newGroupName);
    setNewGroupName("");
  };

  const handleSaveRename = (oldName: string) => {
    if (editingValue.trim() && editingValue.trim() !== oldName) {
      renameFolder(oldName, editingValue.trim());
      if (activeFolder === oldName) setActiveFolder(editingValue.trim());
    }
    setEditingGroup(null);
    setEditingValue("");
  };

  return (
    <div className="flex flex-col gap-3.5 lg:h-full lg:overflow-hidden">
      {/* Header */}
      <header className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#0F172A]">
            Posta
          </h1>
          <p className="text-xs text-[#64748B]">
            Smistamento per raggruppamenti personalizzati e bozze AI
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Live Presentation Simulation */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1">
            <button
              type="button"
              onClick={simulateIncomingEmail}
              title="Simula arrivo email live (Shift+E)"
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 transition hover:bg-teal-100"
            >
              <Radio className="h-3.5 w-3.5 text-[#14B8A6]" />
              Simula arrivo
            </button>
            <select
              aria-label="Timer simulazione live"
              value={simIntervalSec}
              onChange={(e) =>
                setSimIntervalSec(Number(e.target.value) as 0 | 15 | 30)
              }
              className="rounded-md bg-transparent px-1.5 py-1 text-[11px] font-medium text-[#64748B] focus:outline-none"
            >
              <option value={0}>Manuale</option>
              <option value={15}>Auto 15s</option>
              <option value={30}>Auto 30s</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowGroupManager((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              showGroupManager
                ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5]"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <FolderCog className="h-3.5 w-3.5" />
            Raggruppamenti
          </button>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca email..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-white py-1.5 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#4F46E5] focus:outline-none"
            />
          </div>
        </div>
      </header>

      {/* Groupings Manager Drawer */}
      {showGroupManager && (
        <section className="shrink-0 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Personalizza raggruppamenti posta
            </h2>
            <button
              type="button"
              onClick={() => setShowGroupManager(false)}
              className="rounded p-1 text-[#64748B] hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {customFolders.map((folder) => (
              <div
                key={folder}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs"
              >
                {editingGroup === folder ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveRename(folder);
                    }}
                    className="inline-flex items-center gap-1"
                  >
                    <input
                      type="text"
                      value={editingValue}
                      onChange={(e) => setEditingValue(e.target.value)}
                      autoFocus
                      className="w-28 rounded border border-[#4F46E5] bg-white px-1.5 py-0.5 text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="text-[#16A34A]"
                      aria-label="Salva nome"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="font-medium text-[#0F172A]">{folder}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGroup(folder);
                        setEditingValue(folder);
                      }}
                      title="Rinomina"
                      className="text-[#64748B] hover:text-[#4F46E5]"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    {customFolders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteFolder(folder);
                          if (activeFolder === folder) setActiveFolder("Tutte");
                        }}
                        title="Elimina"
                        className="text-[#64748B] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateGroup} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Nuovo raggruppamento (es. Partner, Legale)..."
              className="w-full max-w-xs rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newGroupName.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Aggiungi
            </button>
          </form>
        </section>
      )}

      {/* Folder Pills */}
      <div className="flex shrink-0 gap-1.5 overflow-x-auto pb-0.5">
        {folders.map((folder) => {
          const count =
            folder === "Tutte"
              ? inboxEmails.length
              : inboxEmails.filter((e) => e.ai.folder === folder).length;
          const active = activeFolder === folder;

          return (
            <button
              key={folder}
              type="button"
              onClick={() => setActiveFolder(folder)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? "bg-[#4F46E5] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300 hover:text-[#0F172A]"
              }`}
            >
              <span>{folder}</span>
              <span
                className={`font-mono-tech rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-[#0F172A]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        <span className="mx-1 w-px shrink-0 self-stretch bg-[#E2E8F0]" aria-hidden />

        {[
          { key: SPAM_SECTION, icon: ShieldAlert, count: spamEmails.length, tone: "red" },
          { key: TRASH_SECTION, icon: Trash2, count: trashEmails.length, tone: "slate" },
        ].map(({ key, icon: Icon, count, tone }) => {
          const active = activeFolder === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveFolder(key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? tone === "red"
                    ? "bg-[#DC2626] text-white"
                    : "bg-[#0F172A] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300 hover:text-[#0F172A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{key}</span>
              <span
                className={`font-mono-tech rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-[#0F172A]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {isSpamView && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/60 px-4 py-2.5">
          <p className="flex items-center gap-2 text-xs text-[#0F172A]">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#DC2626]" />
            Email riconosciute come spam o phishing da domini bloccati, domini sosia e
            richieste sospette. Non compaiono nel briefing.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={scanForSpam}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
              Controlla posta in arrivo
            </button>
            <button
              type="button"
              disabled={spamEmails.length === 0}
              onClick={() => moveToTrash(spamEmails.map((e) => e.id))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Sposta tutto nel cestino
            </button>
          </div>
        </div>
      )}

      {isTrashView && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5">
          <p className="flex items-center gap-2 text-xs text-[#64748B]">
            <Trash2 className="h-4 w-4 shrink-0" />
            Le email nel cestino vengono eliminate definitivamente dopo {TRASH_RETENTION_DAYS} giorni.
          </p>
          <button
            type="button"
            disabled={trashEmails.length === 0}
            onClick={() => {
              if (
                window.confirm(
                  `Eliminare definitivamente ${trashEmails.length} email? L'operazione non si può annullare.`
                )
              ) {
                emptyTrash();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Svuota cestino
          </button>
        </div>
      )}

      {/* Master-Detail */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
        {/* Email List */}
        <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1 lg:col-span-5 lg:max-h-none">
          {filteredEmails.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
              {isTrashView
                ? "Il cestino è vuoto."
                : isSpamView
                  ? "Nessuno spam: la posta è pulita."
                  : "Nessuna email trovata in questo raggruppamento."}
            </div>
          ) : (
            filteredEmails.map((em) => {
              const c = resolveContact(em.fromId, em.from, contacts);
              const isSelected = selectedEmail?.id === em.id;

              return (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => setSelectedEmailId(em.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-[#4F46E5] bg-indigo-50/40"
                      : "border-[#E2E8F0] bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <PriorityBadge priority={em.ai.priority} />
                      <span className="truncate text-xs font-semibold text-[#0F172A]">
                        {c?.name ?? em.from}
                      </span>
                      {c?.tier === "vip" && (
                        <Crown className="h-3 w-3 shrink-0 text-amber-500" />
                      )}
                    </div>
                    <span className="font-mono-tech shrink-0 text-[11px] text-[#64748B]">
                      {formatTimeShort(em.date)}
                    </span>
                  </div>

                  <p className="mt-1 truncate text-sm font-medium text-[#0F172A]">
                    {em.subject}
                  </p>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-[#64748B]">
                      {em.ai.summary}
                    </p>
                    {em.status === "gestita" && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                    )}
                    {em.ai.spamSuspected && !em.ai.isSpam && (
                      <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                        Possibile spam
                      </span>
                    )}
                    {isInTrash(em) && trashExpiresAt(em) && (
                      <span className="font-mono-tech shrink-0 text-[10px] text-[#64748B]">
                        fino al {formatDateShort(trashExpiresAt(em)!.toISOString())}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Email Detail */}
        <div className="overflow-y-auto lg:col-span-7">
          {!selectedEmail ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B]">
              Seleziona un&apos;email per visualizzarne i dettagli.
            </div>
          ) : (
            <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
              {/* Top Meta & Quick Folder Move */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={selectedEmail.ai.priority} />
                    {!selectedInTrash && !selectedEmail.ai.isSpam && (
                    <select
                      aria-label="Sposta in raggruppamento"
                      value={selectedEmail.ai.folder}
                      onChange={(e) =>
                        moveEmailToFolder(selectedEmail.id, e.target.value)
                      }
                      className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                    >
                      {customFolders.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                    )}
                    <span className="text-[11px] text-[#64748B]">
                      {formatDateShort(selectedEmail.date)} ·{" "}
                      {formatTimeShort(selectedEmail.date)}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-[#0F172A]">
                    {selectedEmail.subject}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Da{" "}
                    <strong className="text-[#0F172A]">
                      {senderContact?.name ?? selectedEmail.from}
                    </strong>{" "}
                    &lt;{selectedEmail.from}&gt;
                  </p>
                </div>

                {!selectedInTrash && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedEmail.status === "da_gestire" && !selectedEmail.ai.isSpam && (
                      <button
                        type="button"
                        onClick={() => postponeEmail(selectedEmail.id)}
                        className="rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]"
                      >
                        Posticipa
                      </button>
                    )}
                    {!selectedEmail.ai.isSpam && (
                      <button
                        type="button"
                        onClick={() => analyzeEmail(selectedEmail.id)}
                        disabled={analyzingIds.includes(selectedEmail.id)}
                        title="Analizza con AI: priorità, task, scadenze e bozze"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#4F46E5] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
                      >
                        {analyzingIds.includes(selectedEmail.id) ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {analyzingIds.includes(selectedEmail.id) ? "Analisi…" : "Analizza con AI"}
                      </button>
                    )}
                    {!selectedEmail.ai.isSpam && (
                      <button
                        type="button"
                        onClick={() => markAsSpam(selectedEmail.id)}
                        title="Segnala come spam"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Spam
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => moveToTrash([selectedEmail.id])}
                      title="Sposta nel cestino"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#64748B] hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Elimina
                    </button>
                  </div>
                )}
              </div>

              {/* Cestino */}
              {selectedInTrash && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs text-[#64748B]">
                    <Trash2 className="h-4 w-4 shrink-0" />
                    Nel cestino
                    {selectedEmail.deletedAt &&
                      ` dal ${formatDateShort(selectedEmail.deletedAt)}`}
                    {selectedExpiry &&
                      ` · eliminazione definitiva il ${formatDateShort(selectedExpiry.toISOString())}`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => restoreFromTrash([selectedEmail.id])}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3 w-3" /> Ripristina
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("Eliminare definitivamente questa email?")) {
                          deleteForever(selectedEmail.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                    >
                      <Trash2 className="h-3 w-3" /> Elimina definitivamente
                    </button>
                  </div>
                </div>
              )}

              {/* Possibile spam non spostato automaticamente */}
              {!selectedInTrash && selectedEmail.ai.spamSuspected && !selectedEmail.ai.isSpam && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-amber-900">
                    <TriangleAlert className="h-4 w-4 shrink-0" />
                    <span>{selectedEmail.ai.flagReason ?? "Possibile spam"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => markAsSpam(selectedEmail.id)}
                      className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700"
                    >
                      Sposta in Spam
                    </button>
                    <button
                      type="button"
                      onClick={() => markNotSpam(selectedEmail.id)}
                      className="rounded-md border border-amber-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-amber-100"
                    >
                      Non è spam
                    </button>
                  </div>
                </div>
              )}

              {/* Spam / New contact alerts */}
              {!selectedInTrash && selectedEmail.ai.isSpam && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#DC2626]">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>{selectedEmail.ai.flagReason ?? "Segnalata come spam"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => markNotSpam(selectedEmail.id)}
                      className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-red-100"
                    >
                      Non è spam
                    </button>
                  </div>
                </div>
              )}

              {/* Analisi AI: perché questa priorità */}
              {!selectedInTrash && !selectedEmail.ai.isSpam && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                      <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" />
                      Priorità {selectedEmail.ai.priority}
                      {selectedEmail.ai.priorityScore !== undefined &&
                        ` · ${selectedEmail.ai.priorityScore}/100`}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {selectedEmail.ai.analyzedAt
                        ? `${selectedEmail.ai.analysisSource === "llm" ? `AI${selectedEmail.ai.analysisProvider ? ` (${selectedEmail.ai.analysisProvider})` : ""}` : "Regole"}`
                        : "Dati demo · premi “Analizza con AI”"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#0F172A]">{selectedEmail.ai.summary}</p>
                  {selectedEmail.ai.priorityFactors && selectedEmail.ai.priorityFactors.length > 0 ? (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {selectedEmail.ai.priorityFactors.map((f) => (
                        <li
                          key={f.factor}
                          className="rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] text-[#64748B]"
                        >
                          {f.factor} <span className="font-mono-tech text-[#0F172A]">+{f.points}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#64748B]">{selectedEmail.ai.priorityReason}</p>
                  )}
                  {selectedEmail.ai.deadlines.length > 0 && (
                    <p className="mt-2 text-[11px] text-amber-800">
                      Scadenze:{" "}
                      {selectedEmail.ai.deadlines
                        .map((d) => `${formatDateShort(d.date)} – ${d.description}`)
                        .join(" · ")}
                    </p>
                  )}
                </div>
              )}

              {/* Task proposti dall'AI, da confermare */}
              {!selectedInTrash && (selectedEmail.ai.suggestedTasks?.length ?? 0) > 0 && (
                <div className="rounded-lg border border-dashed border-[#14B8A6] bg-teal-50/50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Task proposti dall&apos;AI ({selectedEmail.ai.suggestedTasks!.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => acceptSuggestedTasks(selectedEmail.id)}
                      className="rounded-md bg-[#14B8A6] px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-600"
                    >
                      Crea task
                    </button>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {selectedEmail.ai.suggestedTasks!.map((t) => (
                      <li key={t.title} className="flex justify-between gap-2 text-xs">
                        <span className="text-[#0F172A]">{t.title}</span>
                        <span className="shrink-0 text-[11px] text-[#64748B]">
                          {contacts.find((c) => c.id === t.ownerId)?.name ?? t.ownerId} ·{" "}
                          {formatDateShort(t.dueDate)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1.5 text-[11px] text-[#64748B]">
                    Non creati in automatico: creazione automatica disattivata nelle impostazioni o analisi poco sicura.
                  </p>
                </div>
              )}

              {/* Body */}
              <EmailBody body={selectedEmail.body} />

              {/* Attachments */}
              {selectedEmail.attachments.length > 0 && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex flex-wrap gap-2">
                    {selectedEmail.attachments.map((att) => (
                      <span
                        key={att.name}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs text-[#0F172A]"
                      >
                        <Paperclip className="h-3 w-3 text-[#64748B]" />
                        {att.name}
                      </span>
                    ))}
                  </div>
                  {selectedEmail.ai.attachmentSummary && (
                    <p className="mt-2 text-xs text-[#64748B]">
                      {selectedEmail.ai.attachmentSummary}
                    </p>
                  )}
                </div>
              )}

              {/* Linked tasks & calendar */}
              {(linkedTasks.length > 0 || linkedCalEvent) && (
                <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  {linkedTasks.map((t) => (
                    <label
                      key={t.id}
                      className="flex cursor-pointer items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() => toggleTask(t.id)}
                          className="accent-[#4F46E5]"
                        />
                        <span
                          className={
                            t.done ? "line-through text-[#64748B]" : "text-[#0F172A]"
                          }
                        >
                          {t.title}
                        </span>
                      </span>
                      <span className="font-mono-tech text-[#64748B]">
                        {contacts.find((c) => c.id === t.ownerId)?.name.split(" ")[0] ?? ""}{" "}
                        {formatDateShort(t.dueDate)}
                      </span>
                    </label>
                  ))}

                  {linkedCalEvent && (
                    <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-[#0F172A]">
                        <Calendar className="h-3.5 w-3.5 text-[#4F46E5]" />
                        {linkedCalEvent.title} ·{" "}
                        {formatTimeShort(linkedCalEvent.start)}
                      </span>
                      {linkedCalEvent.status === "draft" ? (
                        <button
                          type="button"
                          onClick={() => confirmCalendarEvent(linkedCalEvent.id)}
                          className="rounded-md bg-[#4F46E5] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#3730A3]"
                        >
                          Conferma invito
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-[#16A34A]">
                          Confermato
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* AI Reply Draft */}
              {selectedEmail.ai.suggestedReply !== null &&
                !selectedEmail.ai.isSpam &&
                !selectedInTrash && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" />
                        Bozza risposta AI
                      </span>
                      <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5 text-[11px]">
                        {(["formale", "cordiale"] as ReplyTone[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => {
                              setTone(t);
                              regenerateReply(selectedEmail.id, t);
                            }}
                            className={`rounded-md px-2.5 py-0.5 font-medium capitalize ${
                              tone === t
                                ? "bg-[#4F46E5] text-white"
                                : "text-[#64748B]"
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <textarea
                      rows={4}
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      className="mt-2.5 w-full rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs leading-relaxed text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                    />

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => approveReply(selectedEmail.id, draftText)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3730A3]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approva e invia
                      </button>
                      <button
                        type="button"
                        onClick={() => regenerateReply(selectedEmail.id, tone)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                      >
                        <RefreshCw className="h-3 w-3" /> Rigenera
                      </button>
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
