import type { Contact, Email, EmailPriority, Settings, Task } from "@/types";

/**
 * Monitoraggio scadenze (client e server):
 * - task scaduti o in scadenza → sollecito all'owner;
 * - scadenze citate nelle email senza task aperti → promemoria;
 * - email che aspettano una risposta oltre la soglia per priorità → avviso.
 */

export type FollowUpKind = "task_overdue" | "task_due_soon" | "deadline" | "reply_missing";

export interface FollowUp {
  id: string;
  kind: FollowUpKind;
  severity: "critical" | "warning";
  title: string;
  detail: string;
  emailId?: string;
  taskId?: string;
  /** Destinatario del sollecito (owner del task o mittente da ricontattare). */
  recipientName: string;
  recipientInternal: boolean;
  dueDate?: string;
  waitingHours?: number;
  lastReminderAt?: string;
  reminderCount: number;
}

/** Ore massime di attesa di una risposta, per priorità. */
export const DEFAULT_REPLY_HOURS: Record<EmailPriority, number> = { alta: 4, media: 24, bassa: 72 };

/** Un sollecito automatico non viene ripetuto prima di queste ore. */
export const AUTO_REMINDER_COOLDOWN_HOURS = 24;

/** "Adesso" coerente con la data demo: giorno di demoToday, ora reale. */
export function demoNow(settings: Pick<Settings, "demoToday">, real = new Date()): Date {
  if (!settings.demoToday) return real;
  const d = new Date(real);
  const [y, m, day] = settings.demoToday.split("-").map(Number);
  d.setFullYear(y, m - 1, day);
  return d;
}

function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return isoDay(d);
}

function daysLate(today: string, due: string): number {
  return Math.round((new Date(`${today}T12:00:00`).getTime() - new Date(`${due}T12:00:00`).getTime()) / 86_400_000);
}

function contactName(id: string | null | undefined, contacts: Contact[], fallback: string): string {
  return contacts.find((c) => c.id === id)?.name ?? fallback;
}

function isActiveEmail(e: Email): boolean {
  return e.status !== "eliminata" && !e.ai.isSpam && !e.ai.isNewsletter;
}

export function computeFollowUps(
  emails: Email[],
  tasks: Task[],
  contacts: Contact[],
  settings: Settings,
  now: Date = demoNow(settings)
): FollowUp[] {
  const today = isoDay(now);
  const tomorrow = addDays(today, 1);
  const replyHours = { ...DEFAULT_REPLY_HOURS, ...(settings.followUps?.replyHours ?? {}) };
  const out: FollowUp[] = [];
  const byId = new Map(emails.map((e) => [e.id, e]));

  // 1. Task aperti scaduti o in scadenza
  for (const t of tasks) {
    if (t.done) continue;
    const email = byId.get(t.emailId);
    if (email && !isActiveEmail(email)) continue;
    if (t.dueDate > tomorrow) continue;
    const late = daysLate(today, t.dueDate);
    const owner = contactName(t.ownerId, contacts, "owner");
    out.push({
      id: `task:${t.id}`,
      kind: late > 0 ? "task_overdue" : "task_due_soon",
      severity: late >= 0 ? "critical" : "warning",
      title: t.title,
      detail:
        late > 0
          ? `Scaduto da ${late} ${late === 1 ? "giorno" : "giorni"} · owner ${owner}`
          : late === 0
            ? `Scade oggi · owner ${owner}`
            : `Scade domani · owner ${owner}`,
      emailId: t.emailId,
      taskId: t.id,
      recipientName: owner,
      recipientInternal: true,
      dueDate: t.dueDate,
      lastReminderAt: t.lastReminderAt,
      reminderCount: t.reminderCount ?? 0,
    });
  }

  // 2. Scadenze citate nelle email ancora da gestire, senza task aperti collegati
  for (const e of emails) {
    if (!isActiveEmail(e) || e.status === "gestita" || e.status === "archiviata") continue;
    const hasOpenTask = tasks.some((t) => t.emailId === e.id && !t.done);
    if (hasOpenTask) continue;
    for (const d of e.ai.deadlines) {
      if (d.date > tomorrow) continue;
      const late = daysLate(today, d.date);
      const sender = contactName(e.fromId, contacts, e.from);
      out.push({
        id: `deadline:${e.id}:${d.date}`,
        kind: "deadline",
        severity: late >= 0 ? "critical" : "warning",
        title: d.description,
        detail:
          late > 0
            ? `Scaduta da ${late} ${late === 1 ? "giorno" : "giorni"} · da ${sender}`
            : late === 0
              ? `Scade oggi · da ${sender}`
              : `Scade domani · da ${sender}`,
        emailId: e.id,
        recipientName: contactName(settings.mailboxOwnerId, contacts, "te"),
        recipientInternal: true,
        dueDate: d.date,
        lastReminderAt: e.lastReminderAt,
        reminderCount: e.reminderCount ?? 0,
      });
    }
  }

  // 3. Risposte mancanti: email che richiedono risposta, ferme oltre la soglia
  for (const e of emails) {
    if (!isActiveEmail(e) || e.status !== "da_gestire") continue;
    if (e.ai.suggestedReply === null) continue;
    const received = new Date(e.date);
    if (Number.isNaN(received.getTime())) continue;
    const hours = Math.floor((now.getTime() - received.getTime()) / 3_600_000);
    const limit = replyHours[e.ai.priority] ?? 24;
    if (hours < limit) continue;
    const sender = contactName(e.fromId, contacts, e.from);
    out.push({
      id: `reply:${e.id}`,
      kind: "reply_missing",
      severity: e.ai.priority === "alta" || hours >= limit * 2 ? "critical" : "warning",
      title: e.subject,
      detail: `${sender} attende una risposta da ${hours >= 48 ? `${Math.floor(hours / 24)} giorni` : `${hours} ore`} (soglia ${limit}h, priorità ${e.ai.priority})`,
      emailId: e.id,
      recipientName: sender,
      recipientInternal: false,
      waitingHours: hours,
      lastReminderAt: e.lastReminderAt,
      reminderCount: e.reminderCount ?? 0,
    });
  }

  const rank = (f: FollowUp) => (f.severity === "critical" ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b) || (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"));
}

/** Testo di sollecito di riserva (senza AI). */
export function templateReminder(f: FollowUp, ownerName: string): string {
  if (f.kind === "reply_missing") {
    return `Promemoria per ${ownerName}: "${f.title}" attende una risposta (${f.detail}). La bozza AI è pronta in Posta.`;
  }
  const when = f.dueDate ? ` (scadenza ${f.dueDate})` : "";
  return `Ciao ${f.recipientName.split(" ")[0]},\nti ricordo l'attività "${f.title}"${when}: ${f.detail.split(" · ")[0].toLowerCase()}. Mi aggiorni sullo stato appena puoi?\n\nGrazie,\n${ownerName}`;
}
