import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readJsonFile, writeJsonFile } from "@/lib/db";
import {
  AUTO_REMINDER_COOLDOWN_HOURS,
  computeFollowUps,
  demoNow,
  templateReminder,
  type FollowUp,
} from "@/lib/followups";
import { generateStructuredJson } from "@/lib/llm";
import type { Contact, Email, Settings, Task } from "@/types";

const bodySchema = z.union([
  z.object({ id: z.string().min(1) }),
  z.object({ action: z.literal("auto") }),
]);

const reminderSchema = z.object({ message: z.string().min(10) });

async function load() {
  const [emails, tasks, contacts, settings] = await Promise.all([
    readJsonFile<Email[]>("emails.json"),
    readJsonFile<Task[]>("tasks.json"),
    readJsonFile<Contact[]>("contacts.json"),
    readJsonFile<Settings>("settings.json"),
  ]);
  return { emails, tasks, contacts, settings };
}

/** Registra l'invio del sollecito sul task o sull'email di riferimento. */
function markReminded(f: FollowUp, emails: Email[], tasks: Task[], at: string) {
  const bump = <T extends { lastReminderAt?: string; reminderCount?: number }>(x: T): T => ({
    ...x,
    lastReminderAt: at,
    reminderCount: (x.reminderCount ?? 0) + 1,
  });
  return {
    tasks: f.taskId ? tasks.map((t) => (t.id === f.taskId ? bump(t) : t)) : tasks,
    emails: !f.taskId && f.emailId ? emails.map((e) => (e.id === f.emailId ? bump(e) : e)) : emails,
  };
}

async function aiReminder(f: FollowUp, email: Email | undefined, ownerName: string, settings: Settings) {
  const prompt =
    f.kind === "reply_missing"
      ? `Scrivi in italiano un breve promemoria (max 3 frasi) per ${ownerName}: deve ancora rispondere all'email "${f.title}" di ${f.recipientName}. Situazione: ${f.detail}. Riassunto email: ${email?.ai.summary ?? ""}. Rispondi SOLO con JSON {"message": string}.`
      : `Scrivi in italiano un sollecito cordiale e professionale (max 4 frasi) da ${ownerName} a ${f.recipientName} per l'attività "${f.title}". Situazione: ${f.detail}. Contesto email: ${email?.ai.summary ?? "nessuno"}. Chiedi un aggiornamento e firma ${ownerName}. Rispondi SOLO con JSON {"message": string}.`;
  const res = await generateStructuredJson(prompt, reminderSchema, settings.ai ?? null);
  return res
    ? { message: res.data.message, source: `${res.provider} · ${res.model}` }
    : { message: templateReminder(f, ownerName), source: "modello predefinito" };
}

export async function GET() {
  const { emails, tasks, contacts, settings } = await load();
  return NextResponse.json({ followUps: computeFollowUps(emails, tasks, contacts, settings) });
}

/**
 * POST { id }            → genera e registra un sollecito (testo AI)
 * POST { action: "auto" } → solleciti automatici, se abilitati nei limiti di autonomia
 * L'invio è simulato: non c'è una casella collegata, il sollecito viene registrato.
 */
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Richiesta non valida" }, { status: 400 });

  const { emails, tasks, contacts, settings } = await load();
  const now = demoNow(settings);
  const at = now.toISOString();
  const ownerName = contacts.find((c) => c.id === settings.mailboxOwnerId)?.name ?? "Il team";
  const followUps = computeFollowUps(emails, tasks, contacts, settings, now);

  if ("action" in parsed.data) {
    if (!settings.autonomy.autoSendReminders) return NextResponse.json({ enabled: false, sent: [] });
    const cooldownMs = AUTO_REMINDER_COOLDOWN_HOURS * 3_600_000;
    const due = followUps.filter(
      (f) =>
        f.kind !== "reply_missing" &&
        f.severity === "critical" &&
        (!f.lastReminderAt || now.getTime() - new Date(f.lastReminderAt).getTime() >= cooldownMs)
    );
    let nextEmails = emails;
    let nextTasks = tasks;
    const sent = due.map((f) => {
      ({ emails: nextEmails, tasks: nextTasks } = markReminded(f, nextEmails, nextTasks, at));
      return { id: f.id, recipientName: f.recipientName, title: f.title, message: templateReminder(f, ownerName) };
    });
    if (sent.length) {
      await Promise.all([writeJsonFile("emails.json", nextEmails), writeJsonFile("tasks.json", nextTasks)]);
    }
    return NextResponse.json({
      enabled: true,
      sent,
      emails: nextEmails.filter((e) => sent.some((s) => s.id.includes(e.id))),
      tasks: nextTasks.filter((t) => sent.some((s) => s.id === `task:${t.id}`)),
    });
  }

  const targetId = parsed.data.id;
  const target = followUps.find((f) => f.id === targetId);
  if (!target) return NextResponse.json({ error: "Sollecito non più necessario" }, { status: 404 });

  const email = emails.find((e) => e.id === target.emailId);
  const { message, source } = await aiReminder(target, email, ownerName, settings);
  const next = markReminded(target, emails, tasks, at);
  await Promise.all([writeJsonFile("emails.json", next.emails), writeJsonFile("tasks.json", next.tasks)]);

  return NextResponse.json({
    message,
    source,
    sentAt: at,
    task: target.taskId ? next.tasks.find((t) => t.id === target.taskId) : undefined,
    email: !target.taskId && target.emailId ? next.emails.find((e) => e.id === target.emailId) : undefined,
  });
}
