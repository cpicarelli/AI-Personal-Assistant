"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  buildInitialCalendarEvents,
  initialContacts,
  initialEmails,
  initialSettings,
  initialTasks,
} from "@/lib/data";
import { computeFollowUps, type FollowUp } from "@/lib/followups";
import {
  SPAM_SECTION,
  isInTrash,
  isReservedSectionName,
  userFolders,
} from "@/lib/mailbox";
import type {
  AutonomySettings,
  CalendarEvent,
  Contact,
  ContactTier,
  Email,
  ReplyTone,
  Settings,
  Task,
  ToastMessage,
} from "@/types";

interface PersistedState {
  emails: Email[];
  contacts: Contact[];
  tasks: Task[];
  settings: Settings;
  calendarEvents: CalendarEvent[];
}

const DEMO_INCOMING_EMAILS: Omit<Email, "id" | "date">[] = [
  {
    fromId: "c2",
    from: "laura.ferrari@acmebank.it",
    to: ["marco.bianchi@draftpunk.it"],
    subject: "URGENTE: Firma addendum SLA entro le 17:00",
    body: "Ciao Marco,\nil team legale di Acme Bank ha appena approvato l'addendum SLA per il go-live di venerdì. Ci serve la tua controfirma entro le 17:00 di oggi per sbloccare il rilascio in produzione.\n\nGrazie,\nLaura",
    attachments: [{ name: "Addendum_SLA_AcmeBank_v2.pdf", type: "pdf", sizeKb: 420 }],
    status: "da_gestire",
    ai: {
      category: "cliente",
      folder: "Clienti VIP",
      isSpam: false,
      isNewsletter: false,
      priority: "alta",
      priorityReason: "Cliente VIP + scadenza odierna entro le 17:00",
      flagReason: null,
      summary: "Acme Bank richiede la controfirma dell'addendum SLA entro le 17:00 per sbloccare il rilascio.",
      deadlines: [{ date: "2026-11-26", description: "Controfirma addendum SLA Acme Bank" }],
      taskIds: [],
      suggestedReply:
        "Ciao Laura,\n\nperfetto, verifico subito l'addendum SLA e ti invio il documento controfirmato prima delle 17:00.\n\nUn saluto,\nMarco",
      calendarEvent: null,
      attachmentSummary: "Addendum SLA v2 (420 KB) pronto per firma digitale.",
      confidence: 0.96,
    },
  },
  {
    fromId: null,
    from: "davide.moretti@finovate.eu",
    to: ["marco.bianchi@draftpunk.it"],
    subject: "Richiesta demo Mailgic per 40 manager",
    body: "Buongiorno Marco,\nabbiamo visto la vostra piattaforma e vorremmo organizzare una call conoscitiva domani mattina alle 11:00 per valutare un rollout su 40 manager.\n\nA presto,\nDavide Moretti",
    attachments: [],
    status: "da_gestire",
    ai: {
      category: "cliente",
      folder: "Nuovi contatti",
      isSpam: false,
      isNewsletter: false,
      priority: "alta",
      priorityReason: "Nuovo lead enterprise interessato a 40 licenze",
      flagReason: null,
      summary: "Finovate richiede una demo per 40 manager domani alle 11:00.",
      deadlines: [{ date: "2026-11-27", description: "Call demo Finovate" }],
      taskIds: [],
      suggestedReply:
        "Buongiorno Davide,\n\ncon molto piacere! Confermo la disponibilità per domani alle 11:00. Le invio a breve l'invito con il link al meeting.\n\nCordiali saluti,\nMarco Bianchi",
      calendarEvent: {
        title: "Demo Mailgic · Finovate",
        start: "2026-11-27T11:00:00",
        durationMinutes: 30,
      },
      attachmentSummary: null,
      confidence: 0.92,
    },
  },
  {
    fromId: "c4",
    from: "elena.marino@novaenergia.it",
    to: ["marco.bianchi@draftpunk.it"],
    subject: "Aggiornamento KPI Q4 e materiali workshop",
    body: "Ciao Marco,\nin allegato trovi le slide aggiornate con i KPI Q4 in vista del nostro prossimo workshop operativo.\n\nA presto,\nElena",
    attachments: [{ name: "KPI_Q4_NovaEnergia.pptx", type: "pptx", sizeKb: 1280 }],
    status: "da_gestire",
    ai: {
      category: "cliente",
      folder: "Clienti standard",
      isSpam: false,
      isNewsletter: false,
      priority: "media",
      priorityReason: "Materiale preparatorio cliente",
      flagReason: null,
      summary: "Elena Marino ha condiviso le slide con i KPI Q4 per il workshop.",
      deadlines: [],
      taskIds: [],
      suggestedReply:
        "Ciao Elena,\n\ngrazie mille per le slide! Le esamino prima del workshop e ti aggiorno.\n\nA presto,\nMarco",
      calendarEvent: null,
      attachmentSummary: "Presentazione KPI Q4 Nova Energia (1.28 MB).",
      confidence: 0.89,
    },
  },
  {
    fromId: null,
    from: "premi@offerte-vincenti.biz",
    to: ["marco.bianchi@draftpunk.it"],
    subject: "Congratulazioni! Hai vinto un buono regalo da 500€",
    body: "Congratulazioni Marco!\nSei stato selezionato come vincitore del nostro premio mensile. Clicca qui per riscattare subito il tuo buono regalo da 500€. Offerta esclusiva valida solo per oggi!",
    attachments: [],
    status: "da_gestire",
    ai: {
      category: "cliente",
      folder: "Nuovi contatti",
      isSpam: false,
      isNewsletter: false,
      priority: "media",
      priorityReason: "Mittente sconosciuto",
      flagReason: null,
      summary: "Comunicazione promozionale su un presunto premio da riscattare.",
      deadlines: [],
      taskIds: [],
      suggestedReply: null,
      calendarEvent: null,
      attachmentSummary: null,
      confidence: 0.7,
    },
  },
  {
    fromId: null,
    from: "sicurezza@acmebank-verifica.com",
    to: ["marco.bianchi@draftpunk.it"],
    subject: "Azione richiesta: verifica il tuo account entro 24 ore",
    body: "Gentile cliente,\nabbiamo rilevato un accesso anomalo. Per evitare il blocco dell'account inserisci le tue credenziali e la password al link seguente entro 24 ore.\n\nServizio Sicurezza",
    attachments: [],
    status: "da_gestire",
    ai: {
      category: "cliente",
      folder: "Nuovi contatti",
      isSpam: false,
      isNewsletter: false,
      priority: "alta",
      priorityReason: "Richiesta con scadenza",
      flagReason: null,
      summary: "Richiesta di verifica dell'account con inserimento delle credenziali.",
      deadlines: [],
      taskIds: [],
      suggestedReply: null,
      calendarEvent: null,
      attachmentSummary: null,
      confidence: 0.7,
    },
  },
];

interface IncomingResponse {
  email: Email;
  tasks?: Task[];
  calendarEvents?: CalendarEvent[];
  analysis?: { source: "llm" | "rules"; provider?: string };
}

interface AnalyzeResponse {
  source: "llm" | "rules";
  provider?: string;
  email: Email;
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  removedTaskIds: string[];
}

export interface SentReminder {
  message: string;
  source: string;
  sentAt: string;
}

interface StandByMeContextValue {
  /** Email non nel cestino (posta, spam). */
  emails: Email[];
  /** Email nel cestino, eliminate definitivamente dopo il periodo di conservazione. */
  trashEmails: Email[];
  contacts: Contact[];
  tasks: Task[];
  settings: Settings;
  calendarEvents: CalendarEvent[];
  toasts: ToastMessage[];
  isChatOpen: boolean;
  setIsChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedEmailId: string | null;
  setSelectedEmailId: (id: string | null) => void;
  selectedCalendarDate: string | null;
  setSelectedCalendarDate: (date: string | null) => void;
  isHydrated: boolean;

  approveReply: (emailId: string, replyText: string) => void;
  regenerateReply: (emailId: string, tone: ReplyTone) => void;
  postponeEmail: (emailId: string) => void;
  markNotSpam: (emailId: string) => void;
  markAsSpam: (emailId: string) => void;
  analyzingIds: string[];
  followUps: FollowUp[];
  sentReminders: Record<string, SentReminder>;
  sendingReminderIds: string[];
  sendReminder: (followUpId: string) => void;
  analyzeEmail: (emailId: string) => void;
  acceptSuggestedTasks: (emailId: string) => void;
  scanForSpam: () => void;
  moveToTrash: (emailIds: string[]) => void;
  restoreFromTrash: (emailIds: string[]) => void;
  deleteForever: (emailId: string) => void;
  emptyTrash: () => void;
  moveEmailToFolder: (emailId: string, folder: string) => void;
  simulateIncomingEmail: () => void;

  createFolder: (name: string) => void;
  renameFolder: (oldName: string, newName: string) => void;
  deleteFolder: (name: string) => void;

  confirmCalendarEvent: (eventId: string) => void;
  discardCalendarEvent: (eventId: string) => void;
  addCalendarEvent: (event: Omit<CalendarEvent, "id">) => void;
  deleteCalendarEvent: (eventId: string) => void;

  addTask: (task: Omit<Task, "id">) => void;
  toggleTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;

  toggleContactTier: (contactId: string) => void;
  updateAutonomy: (next: AutonomySettings) => void;
  updatePrivacy: (next: Settings["privacy"]) => void;
  updateAiModel: (selection: Settings["ai"]) => void;
  toggleGoogleCalendar: (accountEmail?: string) => void;
  syncGoogleCalendar: () => void;
  sendSollecito: (emailId: string, title: string) => void;
  dismissToast: (toastId: string) => void;
  resetDemo: () => void;
}

const StandByMeContext = createContext<StandByMeContextValue | null>(null);

function createDefaultState(): PersistedState {
  const emails = structuredClone(initialEmails);
  const contacts = structuredClone(initialContacts);
  const tasks = structuredClone(initialTasks);
  const settings = structuredClone(initialSettings);
  const calendarEvents = buildInitialCalendarEvents(emails, contacts);
  return { emails, contacts, tasks, settings, calendarEvents };
}

export function StandByMeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<PersistedState>(() => createDefaultState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>("e1");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(
    "2026-11-26"
  );
  const [isHydrated, setIsHydrated] = useState(false);
  const simCounterRef = useRef(0);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setIsChatOpen(false);
    }

    let cancelled = false;
    fetch("/api/state", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<PersistedState> | null) => {
        if (cancelled || !data) return;
        if (data.emails && data.contacts && data.tasks && data.settings) {
          setState({
            emails: data.emails,
            contacts: data.contacts,
            tasks: data.tasks,
            settings: {
              ...data.settings,
              folders: userFolders(data.settings.folders),
            },
            calendarEvents:
              data.calendarEvents ??
              buildInitialCalendarEvents(data.emails, data.contacts),
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsHydrated(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "/") {
        e.preventDefault();
        setIsChatOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((toastId: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== toastId));
  }, []);

  const approveReply = useCallback(
    (emailId: string, replyText: string) => {
      const target = state.emails.find((e) => e.id === emailId);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          e.id === emailId
            ? {
                ...e,
                status: "gestita",
                ai: { ...e.ai, suggestedReply: replyText },
              }
            : e
        ),
      }));

      fetch(`/api/drafts/${emailId}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "reply", editedText: replyText }),
      }).catch(() => {});

      pushToast({
        title: "Risposta inviata e archiviata",
        description: `"${target.subject}" segnata come gestita.`,
        variant: "success",
      });
    },
    [state.emails, pushToast]
  );

  const regenerateReply = useCallback(
    (emailId: string, tone: ReplyTone) => {
      const target = state.emails.find((e) => e.id === emailId);
      if (!target) return;

      const sender = state.contacts.find((c) => c.id === target.fromId);
      const firstName = sender?.name.split(" ")[0] ?? "Gentile cliente";

      const baseBody =
        tone === "formale"
          ? `Gentile ${firstName},\n\nla ringrazio per la comunicazione in merito a "${target.subject}". Confermo la presa in carico da parte del nostro team e provvederò ad aggiornarla puntualmente secondo le tempistiche concordate.\n\nCordiali saluti,\nMarco Bianchi`
          : `Ciao ${firstName},\n\ngrazie mille per il messaggio su "${target.subject}"! Ho già preso in carico la richiesta e ti aggiorno a stretto giro con tutti i dettagli.\n\nA presto,\nMarco`;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          e.id === emailId
            ? { ...e, ai: { ...e.ai, suggestedReply: baseBody } }
            : e
        ),
      }));

      fetch("/api/emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: emailId, suggestedReply: baseBody }),
      }).catch(() => {});

      pushToast({
        title: `Bozza rigenerata (${tone})`,
        description: "Il testo è stato adattato al tono selezionato.",
        variant: "info",
      });
    },
    [state.emails, state.contacts, pushToast]
  );

  const postponeEmail = useCallback(
    (emailId: string) => {
      const target = state.emails.find((e) => e.id === emailId);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          e.id === emailId ? { ...e, status: "posticipata" } : e
        ),
      }));

      fetch("/api/emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: emailId, status: "posticipata" }),
      }).catch(() => {});

      pushToast({
        title: "Email posticipata",
        description: `"${target.subject}" spostata a più tardi.`,
        variant: "info",
      });
    },
    [state.emails, pushToast]
  );

  const patchEmails = useCallback(
    (body: Record<string, unknown>): Promise<Email[] | null> =>
      fetch("/api/emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { emails?: Email[] } | null) => data?.emails ?? null)
        .catch(() => null),
    []
  );

  /** Sostituisce nello stato le email aggiornate dal server (fonte di verità). */
  const mergeServerEmails = useCallback((updated: Email[] | null) => {
    if (!updated || updated.length === 0) return;
    const byId = new Map(updated.map((e) => [e.id, e]));
    setState((prev) => ({
      ...prev,
      emails: prev.emails.map((e) => byId.get(e.id) ?? e),
    }));
  }, []);

  const markNotSpam = useCallback(
    (emailId: string) => {
      const target = state.emails.find((e) => e.id === emailId);
      if (!target) return;

      const folders = userFolders(state.settings.folders);
      const restoreTo =
        target.ai.folderBeforeSpam && folders.includes(target.ai.folderBeforeSpam)
          ? target.ai.folderBeforeSpam
          : folders.includes("Nuovi contatti")
            ? "Nuovi contatti"
            : folders[0] ?? "Nuovi contatti";
      const wasSpam = target.ai.isSpam;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          e.id === emailId
            ? {
                ...e,
                status: wasSpam ? "da_gestire" : e.status,
                ai: {
                  ...e.ai,
                  isSpam: false,
                  spamSuspected: false,
                  flagReason: null,
                  folder: wasSpam ? restoreTo : e.ai.folder,
                },
              }
            : e
        ),
      }));

      patchEmails({ action: "mark_not_spam", id: emailId }).then(mergeServerEmails);

      pushToast({
        title: wasSpam ? "Spostata fuori da Spam" : "Avviso spam rimosso",
        description: wasSpam
          ? `"${target.subject}" spostata in ${restoreTo}.`
          : `"${target.subject}" resta in posta.`,
        variant: "success",
      });
    },
    [state.emails, state.settings.folders, pushToast, patchEmails, mergeServerEmails]
  );

  const markAsSpam = useCallback(
    (emailId: string) => {
      const target = state.emails.find((e) => e.id === emailId);
      if (!target || target.ai.isSpam) return;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          e.id === emailId
            ? {
                ...e,
                status: "archiviata",
                ai: {
                  ...e.ai,
                  isSpam: true,
                  spamSuspected: false,
                  folderBeforeSpam: e.ai.folder,
                  folder: SPAM_SECTION,
                  priority: "bassa",
                  suggestedReply: null,
                },
              }
            : e
        ),
      }));

      patchEmails({ action: "mark_spam", id: emailId }).then(mergeServerEmails);

      pushToast({
        title: "Spostata in Spam",
        description: `"${target.subject}"`,
        variant: "info",
      });
    },
    [state.emails, pushToast, patchEmails, mergeServerEmails]
  );

  const [analyzingIds, setAnalyzingIds] = useState<string[]>([]);
  const [sentReminders, setSentReminders] = useState<Record<string, SentReminder>>({});
  const [sendingReminderIds, setSendingReminderIds] = useState<string[]>([]);
  const [clockTick, setClockTick] = useState(0);

  // Ricalcola le risposte mancanti con il passare del tempo.
  useEffect(() => {
    const timer = setInterval(() => setClockTick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  const applyReminderUpdate = useCallback((task?: Task, email?: Email) => {
    setState((prev) => ({
      ...prev,
      tasks: task ? prev.tasks.map((t) => (t.id === task.id ? task : t)) : prev.tasks,
      emails: email ? prev.emails.map((e) => (e.id === email.id ? email : e)) : prev.emails,
    }));
  }, []);

  const sendReminder = useCallback(
    (followUpId: string) => {
      setSendingReminderIds((prev) => [...prev, followUpId]);
      fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: followUpId }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            data: (SentReminder & { task?: Task; email?: Email }) | null
          ) => {
            if (!data) {
              pushToast({ title: "Sollecito non inviato", description: "Riprova tra poco.", variant: "error" });
              return;
            }
            applyReminderUpdate(data.task, data.email);
            setSentReminders((prev) => ({
              ...prev,
              [followUpId]: { message: data.message, source: data.source, sentAt: data.sentAt },
            }));
            pushToast({
              title: followUpId.startsWith("reply:") ? "Promemoria registrato" : "Sollecito inviato",
              description: `Testo generato da ${data.source}.`,
              variant: "success",
            });
          }
        )
        .catch(() =>
          pushToast({ title: "Sollecito non inviato", description: "Riprova tra poco.", variant: "error" })
        )
        .finally(() => setSendingReminderIds((prev) => prev.filter((id) => id !== followUpId)));
    },
    [pushToast, applyReminderUpdate]
  );

  // Solleciti automatici (se abilitati nei limiti di autonomia), una volta caricati i dati.
  const autoRemindersRan = useRef(false);
  useEffect(() => {
    if (!isHydrated || autoRemindersRan.current || !state.settings.autonomy.autoSendReminders) return;
    autoRemindersRan.current = true;
    fetch("/api/followups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "auto" }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            sent: Array<{ id: string; recipientName: string; title: string; message: string }>;
            tasks?: Task[];
            emails?: Email[];
          } | null
        ) => {
          if (!data || data.sent.length === 0) return;
          const tasksById = new Map((data.tasks ?? []).map((t) => [t.id, t]));
          const emailsById = new Map((data.emails ?? []).map((e) => [e.id, e]));
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) => tasksById.get(t.id) ?? t),
            emails: prev.emails.map((e) => emailsById.get(e.id) ?? e),
          }));
          const at = new Date().toISOString();
          setSentReminders((prev) => ({
            ...prev,
            ...Object.fromEntries(
              data.sent.map((s) => [s.id, { message: s.message, source: "automatico", sentAt: at }])
            ),
          }));
          pushToast({
            title: `${data.sent.length} solleciti automatici inviati`,
            description: data.sent
              .slice(0, 3)
              .map((s) => s.recipientName)
              .join(", "),
            variant: "info",
          });
        }
      )
      .catch(() => {});
  }, [isHydrated, state.settings.autonomy.autoSendReminders, pushToast]);

  const analyzeEmail = useCallback(
    (emailId: string) => {
      setAnalyzingIds((prev) => (prev.includes(emailId) ? prev : [...prev, emailId]));
      fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailId }),
      })
        .then((res) => (res.ok ? (res.json() as Promise<AnalyzeResponse>) : null))
        .then((data) => {
          if (!data) {
            pushToast({ title: "Analisi non riuscita", description: "Riprova tra poco.", variant: "error" });
            return;
          }
          const removed = new Set(data.removedTaskIds);
          setState((prev) => ({
            ...prev,
            emails: prev.emails.map((e) => (e.id === emailId ? data.email : e)),
            tasks: [...prev.tasks.filter((t) => !removed.has(t.id)), ...data.tasks],
            calendarEvents: data.calendarEvents.length
              ? [
                  ...prev.calendarEvents.filter(
                    (ev) => !(ev.emailId === emailId && ev.status === "draft")
                  ),
                  ...data.calendarEvents,
                ]
              : prev.calendarEvents,
          }));
          const suggested = data.email.ai.suggestedTasks?.length ?? 0;
          pushToast({
            title:
              data.source === "llm"
                ? `Analisi AI completata${data.provider ? ` (${data.provider})` : ""}`
                : "AI non disponibile: analisi a regole",
            description: `Priorità ${data.email.ai.priority} (${data.email.ai.priorityScore ?? "-"}/100)${
              data.tasks.length ? ` · ${data.tasks.length} task creati` : ""
            }${suggested ? ` · ${suggested} task proposti` : ""}`,
            variant: data.source === "llm" ? "success" : "warning",
          });
        })
        .catch(() =>
          pushToast({ title: "Analisi non riuscita", description: "Riprova tra poco.", variant: "error" })
        )
        .finally(() => setAnalyzingIds((prev) => prev.filter((id) => id !== emailId)));
    },
    [pushToast]
  );

  const acceptSuggestedTasks = useCallback(
    (emailId: string) => {
      fetch("/api/emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept_suggested_tasks", id: emailId }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { emails: Email[]; tasks: Task[] } | null) => {
          if (!data || data.tasks.length === 0) return;
          const updated = data.emails[0];
          setState((prev) => ({
            ...prev,
            emails: prev.emails.map((e) => (e.id === updated.id ? updated : e)),
            tasks: [...prev.tasks, ...data.tasks],
          }));
          pushToast({
            title: "Task creati",
            description: `${data.tasks.length} task aggiunti alla checklist.`,
            variant: "success",
          });
        })
        .catch(() => {});
    },
    [pushToast]
  );

  const scanForSpam = useCallback(() => {
    patchEmails({ action: "scan_spam" }).then((updated) => {
      mergeServerEmails(updated);
      const moved = updated?.filter((e) => e.ai.isSpam).length ?? 0;
      const suspected = updated?.filter((e) => e.ai.spamSuspected).length ?? 0;
      pushToast({
        title: updated === null ? "Controllo spam non riuscito" : "Controllo spam completato",
        description:
          updated === null
            ? "Riprova tra poco."
            : moved + suspected === 0
              ? "Nessuna nuova email sospetta in posta."
              : `${moved} spostate in Spam${suspected ? `, ${suspected} segnalate come possibile spam` : ""}.`,
        variant: updated === null ? "error" : moved + suspected > 0 ? "warning" : "success",
      });
    });
  }, [patchEmails, mergeServerEmails, pushToast]);

  const moveToTrash = useCallback(
    (emailIds: string[]) => {
      const ids = new Set(emailIds);
      const targets = state.emails.filter((e) => ids.has(e.id) && !isInTrash(e));
      if (targets.length === 0) return;
      const now = new Date().toISOString();

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          ids.has(e.id) && !isInTrash(e)
            ? { ...e, status: "eliminata", statusBeforeDelete: e.status, deletedAt: now }
            : e
        ),
      }));
      if (selectedEmailId && ids.has(selectedEmailId)) setSelectedEmailId(null);

      patchEmails({ action: "trash", ids: targets.map((e) => e.id) }).then(mergeServerEmails);

      pushToast({
        title: targets.length === 1 ? "Email spostata nel cestino" : `${targets.length} email spostate nel cestino`,
        description:
          targets.length === 1
            ? `"${targets[0].subject}"`
            : "Puoi ripristinarle dal Cestino entro 30 giorni.",
        variant: "info",
      });
    },
    [state.emails, selectedEmailId, patchEmails, mergeServerEmails, pushToast]
  );

  const restoreFromTrash = useCallback(
    (emailIds: string[]) => {
      const ids = new Set(emailIds);
      const targets = state.emails.filter((e) => ids.has(e.id) && isInTrash(e));
      if (targets.length === 0) return;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) => {
          if (!ids.has(e.id) || !isInTrash(e)) return e;
          const { deletedAt: _d, statusBeforeDelete, ...rest } = e;
          return { ...rest, status: statusBeforeDelete ?? "da_gestire" };
        }),
      }));

      patchEmails({ action: "restore", ids: targets.map((e) => e.id) }).then(mergeServerEmails);

      pushToast({
        title: targets.length === 1 ? "Email ripristinata" : `${targets.length} email ripristinate`,
        description: targets.length === 1 ? `"${targets[0].subject}"` : undefined,
        variant: "success",
      });
    },
    [state.emails, patchEmails, mergeServerEmails, pushToast]
  );

  const deleteForever = useCallback(
    (emailId: string) => {
      const target = state.emails.find((e) => e.id === emailId && isInTrash(e));
      if (!target) return;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.filter((e) => e.id !== emailId),
      }));
      if (selectedEmailId === emailId) setSelectedEmailId(null);

      fetch(`/api/emails?id=${encodeURIComponent(emailId)}`, { method: "DELETE" }).catch(() => {});

      pushToast({
        title: "Email eliminata definitivamente",
        description: `"${target.subject}"`,
        variant: "info",
      });
    },
    [state.emails, selectedEmailId, pushToast]
  );

  const emptyTrash = useCallback(() => {
    const count = state.emails.filter(isInTrash).length;
    if (count === 0) return;

    setState((prev) => ({
      ...prev,
      emails: prev.emails.filter((e) => !isInTrash(e)),
    }));

    fetch("/api/emails?scope=trash", { method: "DELETE" }).catch(() => {});

    pushToast({
      title: "Cestino svuotato",
      description: `${count} email eliminate definitivamente.`,
      variant: "info",
    });
  }, [state.emails, pushToast]);

  const moveEmailToFolder = useCallback(
    (emailId: string, folder: string) => {
      const target = state.emails.find((e) => e.id === emailId);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        emails: prev.emails.map((e) =>
          e.id === emailId ? { ...e, ai: { ...e.ai, folder } } : e
        ),
      }));

      fetch("/api/emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: emailId, folder }),
      }).catch(() => {});

      pushToast({
        title: "Raggruppamento aggiornato",
        description: `Email spostata in "${folder}".`,
        variant: "info",
      });
    },
    [state.emails, pushToast]
  );

  const simulateIncomingEmail = useCallback(() => {
    const idx = simCounterRef.current % DEMO_INCOMING_EMAILS.length;
    simCounterRef.current += 1;
    const template = DEMO_INCOMING_EMAILS[idx];
    const newId = `e-live-${Date.now()}`;
    const folders = userFolders(state.settings.folders);
    const assignedFolder = folders.includes(template.ai.folder)
      ? template.ai.folder
      : folders[0] ?? "Interno";

    const incoming: Email = {
      ...structuredClone(template),
      id: newId,
      date: new Date().toISOString(),
      ai: {
        ...structuredClone(template.ai),
        folder: assignedFolder,
      },
    };

    // Il server applica il filtro spam prima di salvare: si usa la sua versione.
    fetch("/api/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(incoming),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IncomingResponse | null) => data ?? { email: incoming })
      .catch((): IncomingResponse => ({ email: incoming }))
      .then((data) => {
        const newEmail = data.email;
        const newTasks = data.tasks ?? [];
        const newEvents = data.calendarEvents ?? [];
        setState((prev) => ({
          ...prev,
          emails: [newEmail, ...prev.emails.filter((e) => e.id !== newEmail.id)],
          tasks: [...prev.tasks, ...newTasks],
          calendarEvents: [...prev.calendarEvents, ...newEvents],
        }));

        if (newEmail.ai.isSpam) {
          pushToast({
            title: newEmail.ai.category === "phishing" ? "Phishing bloccato" : "Spam bloccato",
            description: `"${newEmail.subject}" spostata in Spam.`,
            variant: "warning",
          });
          return;
        }

        setSelectedEmailId(newId);
        const aiInfo =
          data.analysis?.source === "llm"
            ? ` · AI: priorità ${newEmail.ai.priority}${newTasks.length ? `, ${newTasks.length} task` : ""}${newEvents.length ? ", invito proposto" : ""}`
            : "";
        pushToast({
          title: newEmail.ai.spamSuspected ? "Nuova email: possibile spam" : "Nuova email ricevuta",
          description: `${newEmail.subject}${aiInfo}`,
          variant: newEmail.ai.spamSuspected
            ? "warning"
            : newEmail.ai.priority === "alta"
              ? "info"
              : "success",
        });
      });
  }, [state.settings.folders, pushToast]);

  const createFolder = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || state.settings.folders.includes(trimmed)) return;
      if (isReservedSectionName(trimmed)) {
        pushToast({
          title: "Nome non disponibile",
          description: `"${trimmed}" è una sezione di sistema.`,
          variant: "warning",
        });
        return;
      }
      const nextFolders = [...state.settings.folders, trimmed];

      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, folders: nextFolders },
      }));

      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folders: nextFolders }),
      }).catch(() => {});

      pushToast({
        title: "Raggruppamento creato",
        description: `Nuova categoria "${trimmed}" salvata.`,
        variant: "success",
      });
    },
    [state.settings.folders, pushToast]
  );

  const renameFolder = useCallback(
    (oldName: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed || oldName === trimmed || state.settings.folders.includes(trimmed))
        return;
      if (isReservedSectionName(trimmed)) {
        pushToast({
          title: "Nome non disponibile",
          description: `"${trimmed}" è una sezione di sistema.`,
          variant: "warning",
        });
        return;
      }

      const nextFolders = state.settings.folders.map((f) =>
        f === oldName ? trimmed : f
      );

      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, folders: nextFolders },
        emails: prev.emails.map((e) =>
          e.ai.folder === oldName
            ? { ...e, ai: { ...e.ai, folder: trimmed } }
            : e
        ),
      }));

      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folders: nextFolders }),
      }).catch(() => {});

      fetch("/api/emails", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rename_folder",
          oldFolder: oldName,
          newFolder: trimmed,
        }),
      }).catch(() => {});

      pushToast({
        title: "Raggruppamento rinominato",
        description: `"${oldName}" → "${trimmed}".`,
        variant: "info",
      });
    },
    [state.settings.folders, pushToast]
  );

  const deleteFolder = useCallback(
    (name: string) => {
      if (state.settings.folders.length <= 1) return;
      const nextFolders = state.settings.folders.filter((f) => f !== name);
      const fallbackFolder = nextFolders[0];
      const affectedIds = state.emails
        .filter((e) => e.ai.folder === name)
        .map((e) => e.id);

      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, folders: nextFolders },
        emails: prev.emails.map((e) =>
          e.ai.folder === name
            ? { ...e, ai: { ...e.ai, folder: fallbackFolder } }
            : e
        ),
      }));

      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folders: nextFolders }),
      }).catch(() => {});

      if (affectedIds.length > 0) {
        fetch("/api/emails", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "rename_folder",
            oldFolder: name,
            newFolder: fallbackFolder,
          }),
        }).catch(() => {});
      }

      pushToast({
        title: "Raggruppamento eliminato",
        description: `"${name}" rimosso. Eventuali email spostate in "${fallbackFolder}".`,
        variant: "info",
      });
    },
    [state.settings.folders, state.emails, pushToast]
  );

  const confirmCalendarEvent = useCallback(
    (eventId: string) => {
      const target = state.calendarEvents.find((ev) => ev.id === eventId);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.map((ev) =>
          ev.id === eventId ? { ...ev, status: "confirmed" } : ev
        ),
      }));

      fetch("/api/calendar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: eventId, status: "confirmed" }),
      }).catch(() => {});

      pushToast({
        title: "Meeting confermato in calendario",
        description: `"${target.title}" aggiunto agli impegni confermati.`,
        variant: "success",
      });
    },
    [state.calendarEvents, pushToast]
  );

  const discardCalendarEvent = useCallback(
    (eventId: string) => {
      const target = state.calendarEvents.find((ev) => ev.id === eventId);
      if (!target) return;

      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.map((ev) =>
          ev.id === eventId ? { ...ev, status: "discarded" } : ev
        ),
      }));

      fetch("/api/calendar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: eventId, status: "discarded" }),
      }).catch(() => {});

      pushToast({
        title: "Bozza invito scartata",
        description: `"${target.title}" rimossa dalle proposte.`,
        variant: "info",
      });
    },
    [state.calendarEvents, pushToast]
  );

  const addCalendarEvent = useCallback(
    (event: Omit<CalendarEvent, "id">) => {
      const newEvent: CalendarEvent = {
        ...event,
        id: `cal-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        calendarEvents: [...prev.calendarEvents, newEvent],
      }));

      fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEvent),
      }).catch(() => {});

      pushToast({
        title: "Evento aggiunto",
        description: `"${newEvent.title}" salvato in calendario.`,
        variant: "success",
      });
    },
    [pushToast]
  );

  const deleteCalendarEvent = useCallback(
    (eventId: string) => {
      const target = state.calendarEvents.find((ev) => ev.id === eventId);
      setState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((ev) => ev.id !== eventId),
      }));

      fetch(`/api/calendar?id=${encodeURIComponent(eventId)}`, {
        method: "DELETE",
      }).catch(() => {});

      if (target) {
        pushToast({
          title: "Evento eliminato",
          description: `"${target.title}" rimosso dal calendario.`,
          variant: "info",
        });
      }
    },
    [state.calendarEvents, pushToast]
  );

  const addTask = useCallback(
    (task: Omit<Task, "id">) => {
      const newTask: Task = {
        ...task,
        id: `t-${Date.now()}`,
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));

      fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask),
      }).catch(() => {});

      pushToast({
        title: "Task aggiunto",
        description: `"${newTask.title}" salvato.`,
        variant: "success",
      });
    },
    [pushToast]
  );

  const toggleTask = useCallback(
    (taskId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextDone = !target.done;

      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, done: nextDone } : t
        ),
      }));

      fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: taskId, done: nextDone }),
      }).catch(() => {});

      pushToast({
        title: nextDone ? "Task completato" : "Task riaperto",
        description: target.title,
        variant: "success",
      });
    },
    [state.tasks, pushToast]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));

      fetch(`/api/tasks?id=${encodeURIComponent(taskId)}`, {
        method: "DELETE",
      }).catch(() => {});

      if (target) {
        pushToast({
          title: "Task eliminato",
          description: target.title,
          variant: "info",
        });
      }
    },
    [state.tasks, pushToast]
  );

  const toggleContactTier = useCallback(
    (contactId: string) => {
      const target = state.contacts.find((c) => c.id === contactId);
      if (!target) return;
      const nextTier: ContactTier = target.tier === "vip" ? "standard" : "vip";

      setState((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === contactId ? { ...c, tier: nextTier } : c
        ),
      }));

      fetch("/api/contacts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: contactId, tier: nextTier }),
      }).catch(() => {});

      pushToast({
        title: `${target.name} impostato come ${nextTier.toUpperCase()}`,
        variant: "info",
      });
    },
    [state.contacts, pushToast]
  );

  const updateAutonomy = useCallback(
    (next: AutonomySettings) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, autonomy: next },
      }));

      fetch("/api/settings/autonomy", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      }).catch(() => {});

      pushToast({
        title: "Livelli di autonomia aggiornati",
        variant: "success",
      });
    },
    [pushToast]
  );

  const updatePrivacy = useCallback((next: Settings["privacy"]) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, privacy: next },
    }));

    fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ privacy: next }),
    }).catch(() => {});
  }, []);

  const updateAiModel = useCallback(
    (selection: Settings["ai"]) => {
      setState((prev) => ({ ...prev, settings: { ...prev.settings, ai: selection ?? null } }));
      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ai: selection ?? null }),
      }).catch(() => {});
      pushToast({
        title: "Modello AI aggiornato",
        description: selection ? `${selection.provider} · ${selection.model}` : "Predefinito da .env.local",
        variant: "info",
      });
    },
    [pushToast]
  );

  const toggleGoogleCalendar = useCallback(
    (accountEmail?: string) => {
      const isConnected = Boolean(state.settings.googleCalendar?.connected);
      const nextGoogle = isConnected
        ? { connected: false, accountEmail: null, lastSyncedAt: null }
        : {
            connected: true,
            accountEmail: accountEmail ?? "marco.bianchi@draftpunk.it",
            lastSyncedAt: new Date().toISOString(),
          };

      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, googleCalendar: nextGoogle },
      }));

      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ googleCalendar: nextGoogle }),
      }).catch(() => {});

      pushToast({
        title: nextGoogle.connected
          ? "Google Calendar collegato"
          : "Google Calendar scollegato",
        description: nextGoogle.connected
          ? `Account ${nextGoogle.accountEmail} sincronizzato.`
          : "Sincronizzazione esterna disattivata.",
        variant: nextGoogle.connected ? "success" : "info",
      });
    },
    [state.settings.googleCalendar?.connected, pushToast]
  );

  const syncGoogleCalendar = useCallback(() => {
    const current = state.settings.googleCalendar;
    if (!current?.connected) return;
    const nextGoogle = { ...current, lastSyncedAt: new Date().toISOString() };

    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, googleCalendar: nextGoogle },
    }));

    fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ googleCalendar: nextGoogle }),
    }).catch(() => {});

    pushToast({
      title: "Calendario sincronizzato",
      description: "Eventi aggiornati con Google Calendar.",
      variant: "success",
    });
  }, [state.settings.googleCalendar, pushToast]);

  const sendSollecito = useCallback(
    (emailId: string, title: string) => {
      pushToast({
        title: "Sollecito preparato e inviato",
        description: `Promemoria inviato per "${title}".`,
        variant: "success",
      });
      void emailId;
    },
    [pushToast]
  );

  const resetDemo = useCallback(() => {
    fetch("/api/state", { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.emails) {
          setState({
            emails: data.emails,
            contacts: data.contacts,
            tasks: data.tasks,
            settings: data.settings,
            calendarEvents: data.calendarEvents,
          });
        } else {
          setState(createDefaultState());
        }
      })
      .catch(() => setState(createDefaultState()));

    setSelectedEmailId("e1");
    setSelectedCalendarDate("2026-11-26");
    pushToast({
      title: "Dati demo ripristinati",
      description: "I file JSON locali sono stati riportati allo stato iniziale.",
      variant: "info",
    });
  }, [pushToast]);

  const followUps = useMemo(
    () => computeFollowUps(state.emails, state.tasks, state.contacts, state.settings),
    // clockTick forza il ricalcolo periodico delle ore di attesa
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.emails, state.tasks, state.contacts, state.settings, clockTick]
  );

  const visibleEmails = useMemo(
    () => state.emails.filter((e) => !isInTrash(e)),
    [state.emails]
  );
  const trashEmails = useMemo(
    () =>
      state.emails
        .filter(isInTrash)
        .sort((a, b) => (b.deletedAt ?? "").localeCompare(a.deletedAt ?? "")),
    [state.emails]
  );

  return (
    <StandByMeContext.Provider
      value={{
        emails: visibleEmails,
        trashEmails,
        contacts: state.contacts,
        tasks: state.tasks,
        settings: state.settings,
        calendarEvents: state.calendarEvents,
        toasts,
        isChatOpen,
        setIsChatOpen,
        selectedEmailId,
        setSelectedEmailId,
        selectedCalendarDate,
        setSelectedCalendarDate,
        isHydrated,
        approveReply,
        regenerateReply,
        postponeEmail,
        markNotSpam,
        markAsSpam,
        analyzingIds,
        followUps,
        sentReminders,
        sendingReminderIds,
        sendReminder,
        analyzeEmail,
        acceptSuggestedTasks,
        scanForSpam,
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
        discardCalendarEvent,
        addCalendarEvent,
        deleteCalendarEvent,
        addTask,
        toggleTask,
        deleteTask,
        toggleContactTier,
        updateAutonomy,
        updatePrivacy,
        updateAiModel,
        toggleGoogleCalendar,
        syncGoogleCalendar,
        sendSollecito,
        dismissToast,
        resetDemo,
      }}
    >
      {children}
    </StandByMeContext.Provider>
  );
}

export function useStandByMe() {
  const ctx = useContext(StandByMeContext);
  if (!ctx) {
    throw new Error("useStandByMe must be used inside StandByMeProvider");
  }
  return ctx;
}
