// Solo dati iniziali (mai scritti a runtime): importare i file del database
// farebbe ricaricare l'app in sviluppo a ogni salvataggio.
import contactsJson from "@/data/seed/contacts.json";
import emailsJson from "@/data/seed/emails.json";
import settingsJson from "@/data/seed/settings.json";
import tasksJson from "@/data/seed/tasks.json";
import type {
  CalendarEvent,
  Contact,
  Email,
  Settings,
  Task,
} from "@/types";

export const initialContacts: Contact[] = contactsJson as Contact[];
export const initialEmails: Email[] = emailsJson as Email[];
export const initialTasks: Task[] = tasksJson as Task[];
export const initialSettings: Settings = settingsJson as Settings;

/**
 * Eventi confermati di base nella settimana del 26 novembre 2026
 * per rendere realistica la vista Calendario accanto alle bozze AI.
 */
export const initialConfirmedCalendarEvents: CalendarEvent[] = [
  {
    id: "cal-base-1",
    title: "Allineamento settimanale team DRAFT PUNK",
    start: "2026-11-26T09:00:00",
    durationMinutes: 45,
    participants: ["Marco Bianchi", "Sara Verdi", "Giulia Russo", "Paolo Greco", "Chiara Lombardi"],
    status: "confirmed",
    location: "Google Meet",
  },
  {
    id: "cal-base-2",
    title: "Check-in trimestrale Nova Energia",
    start: "2026-11-26T15:30:00",
    durationMinutes: 45,
    participants: ["Marco Bianchi", "Elena Marino"],
    status: "confirmed",
    location: "Microsoft Teams",
  },
  {
    id: "cal-base-3",
    title: "Review pipeline Q4 con Sales",
    start: "2026-11-27T10:30:00",
    durationMinutes: 60,
    participants: ["Marco Bianchi", "Paolo Greco"],
    status: "confirmed",
    location: "Sala Riunioni B",
  },
];

/**
 * Estrae le bozze di evento calendario dalle email con `ai.calendarEvent != null`.
 */
export function buildInitialCalendarEvents(
  emails: Email[],
  contacts: Contact[]
): CalendarEvent[] {
  const drafts: CalendarEvent[] = emails
    .filter((e) => e.ai.calendarEvent !== null)
    .map((e) => {
      const sender = e.fromId
        ? contacts.find((c) => c.id === e.fromId)?.name ?? e.from
        : e.from;
      return {
        id: `cal-draft-${e.id}`,
        emailId: e.id,
        title: e.ai.calendarEvent!.title,
        start: e.ai.calendarEvent!.start,
        durationMinutes: e.ai.calendarEvent!.durationMinutes,
        participants: ["Marco Bianchi", sender],
        status: "draft" as const,
        location: "Da confermare",
      };
    });

  return [...initialConfirmedCalendarEvents, ...drafts];
}

export function resolveContact(
  fromId: string | null,
  fromEmail: string,
  contacts: Contact[]
): Contact | null {
  if (fromId) {
    const byId = contacts.find((c) => c.id === fromId);
    if (byId) return byId;
  }
  return contacts.find((c) => c.email.toLowerCase() === fromEmail.toLowerCase()) ?? null;
}

export function formatItalianDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatTimeShort(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDateShort(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
  }).format(date);
}
