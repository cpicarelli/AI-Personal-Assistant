import { analyzeEmailWithAi, type AnalysisOutcome } from "@/lib/analysis";
import { readJsonFile, writeJsonFile } from "@/lib/db";
import type { CalendarEvent, Contact, Email, Settings, Task } from "@/types";

function todayOf(settings: Settings): string {
  return settings.demoToday || new Date().toISOString().slice(0, 10);
}

/**
 * Analizza un'email con l'AI e salva il risultato (email, task creati, inviti).
 * In caso di rianalisi sostituisce i task AI ancora aperti e le bozze d'invito precedenti.
 */
export type PersistedAnalysis = AnalysisOutcome & { removedTaskIds: string[] };

export async function analyzeAndPersist(email: Email): Promise<PersistedAnalysis> {
  const [settings, contacts, tasks, calendar] = await Promise.all([
    readJsonFile<Settings>("settings.json"),
    readJsonFile<Contact[]>("contacts.json"),
    readJsonFile<Task[]>("tasks.json"),
    readJsonFile<CalendarEvent[]>("calendar.json"),
  ]);

  const aiTaskPrefix = `t-ai-${email.id}-`;
  const staleTaskIds = new Set(
    tasks.filter((t) => t.id.startsWith(aiTaskPrefix) && !t.done).map((t) => t.id)
  );
  const base: Email = {
    ...email,
    ai: { ...email.ai, taskIds: email.ai.taskIds.filter((id) => !staleTaskIds.has(id)) },
  };

  const outcome = await analyzeEmailWithAi(base, { settings, contacts, today: todayOf(settings) });

  const nextTasks = [...tasks.filter((t) => !staleTaskIds.has(t.id)), ...outcome.tasks];
  const nextCalendar = outcome.calendarEvents.length
    ? [
        ...calendar.filter((ev) => !(ev.emailId === email.id && ev.status === "draft")),
        ...outcome.calendarEvents,
      ]
    : calendar;

  const emails = await readJsonFile<Email[]>("emails.json");
  const nextEmails = emails.some((e) => e.id === email.id)
    ? emails.map((e) => (e.id === email.id ? outcome.email : e))
    : [outcome.email, ...emails];

  await Promise.all([
    writeJsonFile("emails.json", nextEmails),
    writeJsonFile("tasks.json", nextTasks),
    nextCalendar !== calendar ? writeJsonFile("calendar.json", nextCalendar) : Promise.resolve(),
  ]);

  return { ...outcome, removedTaskIds: [...staleTaskIds] };
}
