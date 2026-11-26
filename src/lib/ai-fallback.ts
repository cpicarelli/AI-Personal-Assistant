import type { Contact, Email, Settings, Task } from "@/types";

export interface LocalChatResult {
  reply: string;
  citedEmailIds: string[];
  citedTaskIds: string[];
}

/**
 * Motore di risposta contestuale locale (fallback garantito quando LLM_API_KEY
 * non è configurata o l'API esterna non risponde). Analizza il dataset reale.
 */
export function generateLocalChatResponse(
  query: string,
  emails: Email[],
  tasks: Task[],
  contacts: Contact[],
  settings: Settings
): LocalChatResult {
  const q = query.toLowerCase().trim();
  const today = settings.demoToday;

  // 1. Richieste su urgenze / oggi
  if (
    q.includes("urgent") ||
    q.includes("priorit") ||
    q.includes("oggi") ||
    q.includes("da fare") ||
    q.includes("cosa devo")
  ) {
    const urgent = emails.filter(
      (e) => e.ai.priority === "alta" && e.status === "da_gestire"
    );
    const todayTasks = tasks.filter((t) => !t.done && t.dueDate <= today);

    if (urgent.length === 0) {
      return {
        reply:
          "Ottima notizia Marco: al momento tutte le email ad alta priorità risultano già gestite!",
        citedEmailIds: [],
        citedTaskIds: todayTasks.map((t) => t.id),
      };
    }

    const lines = urgent.map((e) => {
      const sender = contacts.find((c) => c.id === e.fromId);
      const label = sender?.company ?? sender?.name ?? e.from;
      return `• **${label}** — ${e.ai.summary} (${e.ai.priorityReason})`;
    });

    return {
      reply: `Hai **${urgent.length} email urgenti** da gestire oggi e **${todayTasks.length} task** in scadenza o scaduti:\n\n${lines.join("\n")}\n\nPuoi cliccare sui chip qui sotto per aprire direttamente il dettaglio o approvare le bozze pronte.`,
      citedEmailIds: urgent.map((e) => e.id),
      citedTaskIds: todayTasks.map((t) => t.id),
    };
  }

  // 2. Richieste su scadenze / ritardi / solleciti
  if (
    q.includes("scaden") ||
    q.includes("passat") ||
    q.includes("ritard") ||
    q.includes("fattur") ||
    q.includes("sollecit")
  ) {
    const overdueTasks = tasks.filter((t) => !t.done && t.dueDate < today);
    const dueTodayTasks = tasks.filter((t) => !t.done && t.dueDate === today);
    const upcomingTasks = tasks.filter((t) => !t.done && t.dueDate > today);

    const overdueEmails = emails.filter((e) =>
      e.ai.deadlines.some((d) => d.date < today)
    );

    return {
      reply: `Ecco la situazione scadenze rispetto a oggi (**${today}**):\n\n• **Scadute:** ${overdueTasks.length} task (es. *${overdueTasks[0]?.title ?? "nessuno"}* — scad. ${overdueTasks[0]?.dueDate ?? "-"})\n• **In scadenza oggi:** ${dueTodayTasks.length} task\n• **Prossimi giorni:** ${upcomingTasks.length} task aperti\n\nTi consiglio di inviare subito un riscontro a **LogiTrans** sulla fattura 2026/418 (scadenza 2026-11-25).`,
      citedEmailIds: overdueEmails.map((e) => e.id),
      citedTaskIds: [...overdueTasks, ...dueTodayTasks].map((t) => t.id),
    };
  }

  // 3. Ricerca per cliente / azienda / persona specifica
  const matchedContact = contacts.find(
    (c) =>
      q.includes(c.name.toLowerCase()) ||
      (c.company && q.includes(c.company.toLowerCase()))
  );

  if (matchedContact || q.includes("acme") || q.includes("nova") || q.includes("medica") || q.includes("retail") || q.includes("logitrans")) {
    const keyword =
      matchedContact?.company?.toLowerCase() ??
      matchedContact?.name.toLowerCase() ??
      (["acme", "nova", "medica", "retail", "logitrans"].find((k) =>
        q.includes(k)
      ) || "");

    const relatedEmails = emails.filter(
      (e) =>
        e.from.toLowerCase().includes(keyword) ||
        e.subject.toLowerCase().includes(keyword) ||
        e.body.toLowerCase().includes(keyword) ||
        (matchedContact && e.fromId === matchedContact.id)
    );
    const relatedEmailIds = new Set(relatedEmails.map((e) => e.id));
    const relatedTasks = tasks.filter((t) => relatedEmailIds.has(t.emailId));

    if (relatedEmails.length > 0) {
      const summaryLines = relatedEmails.map(
        (e) => `• **${e.subject}** (${e.status.replace("_", " ")}): ${e.ai.summary}`
      );
      return {
        reply: `Ecco il riepilogo aggiornato per **${matchedContact?.company ?? matchedContact?.name ?? keyword.toUpperCase()}**:\n\n${summaryLines.join("\n")}\n\nCi sono **${relatedTasks.filter((t) => !t.done).length} task aperti** collegati.`,
        citedEmailIds: relatedEmails.map((e) => e.id),
        citedTaskIds: relatedTasks.map((t) => t.id),
      };
    }
  }

  // 4. Richieste su meeting / calendario
  if (q.includes("meeting") || q.includes("call") || q.includes("calendario") || q.includes("riunion")) {
    const meetingEmails = emails.filter((e) => e.ai.calendarEvent !== null);
    const lines = meetingEmails.map(
      (e) =>
        `• **${e.ai.calendarEvent!.title}** — ${e.ai.calendarEvent!.start.replace("T", " alle ").slice(0, 18)} (${e.ai.calendarEvent!.durationMinutes} min)`
    );
    return {
      reply: `Ho rilevato **${meetingEmails.length} richieste di meeting** con bozza di invito pronta:\n\n${lines.join("\n")}`,
      citedEmailIds: meetingEmails.map((e) => e.id),
      citedTaskIds: [],
    };
  }

  // 5. Richieste su newsletter o spam
  if (q.includes("newsletter") || q.includes("spam") || q.includes("phishing")) {
    const newsletters = emails.filter((e) => e.ai.isNewsletter);
    const spam = emails.filter((e) => e.ai.isSpam);
    return {
      reply: `Ho filtrato automaticamente **${newsletters.length} newsletter** nel Digest di fine giornata e bloccato **${spam.length} messaggi sospetti** (incluso 1 tentativo di phishing verso \`draftpunk-security.co\`).`,
      citedEmailIds: [...newsletters, ...spam].map((e) => e.id),
      citedTaskIds: [],
    };
  }

  // 6. Risposta generica intelligente
  const pendingCount = emails.filter((e) => e.status === "da_gestire").length;
  const openTasks = tasks.filter((t) => !t.done).length;
  return {
    reply: `Ciao Marco! Al momento hai **${pendingCount} email da gestire** e **${openTasks} task aperti**.\n\nPuoi chiedermi ad esempio:\n• *"Cosa è urgente oggi?"*\n• *"Riassumi la situazione con Acme Bank"*\n• *"Quali scadenze sono già passate?"*\n• *"Quali meeting devo confermare?"*`,
    citedEmailIds: emails
      .filter((e) => e.ai.priority === "alta" && e.status === "da_gestire")
      .slice(0, 3)
      .map((e) => e.id),
    citedTaskIds: [],
  };
}
