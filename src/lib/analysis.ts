import { z } from "zod";
import { generateStructuredJson } from "@/lib/llm";
import { userFolders } from "@/lib/mailbox";
import type {
  CalendarEvent,
  Contact,
  Email,
  EmailCategory,
  EmailDeadline,
  EmailPriority,
  PriorityFactor,
  SenderClass,
  Settings,
  SuggestedTask,
  Task,
} from "@/types";

/**
 * Analisi AI di un'email (server).
 * L'LLM legge e interpreta: categoria, newsletter, riassunto, scadenze, task con owner,
 * bozza di risposta e di invito. Le regole (Impostazioni) decidono in modo trasparente:
 * punteggio di priorità (VIP / CEO, scadenze, urgenza), cartella, owner, autonomia.
 */

const DEFAULT_SCORING = {
  senderPoints: { vip: 35, nuovo_contatto: 30, standard: 20, fornitore: 15, interno: 10, sconosciuto: 0 },
  deadlinePoints: { scaduta_o_oggi: 25, entro_2_giorni: 20, entro_7_giorni: 10 },
  urgentKeywordPoints: 10,
  actionRequestedPoints: 10,
  aiMaxPoints: 20,
  thresholds: { alta: 60, media: 35 },
};

const TOP_ROLE_RE = /\b(ceo|cfo|cto|coo|amministratore delegato|direttore generale|presidente|founder|fondatore)\b/i;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const llmSchema = z.object({
  category: z.enum(["cliente", "fornitore", "interno", "newsletter", "spam", "phishing"]),
  summary: z.string().min(1),
  actionRequested: z.boolean(),
  importance: z.number().min(0).max(1),
  importanceReason: z.string(),
  senderIsTopManagement: z.boolean().default(false),
  deadlines: z.array(z.object({ date: isoDate, description: z.string() })).default([]),
  tasks: z
    .array(
      z.object({
        title: z.string().min(3),
        owner: z.string().nullable().default(null),
        dueDate: isoDate.nullable().default(null),
      })
    )
    .default([]),
  suggestedReply: z.string().nullable().default(null),
  calendarEvent: z
    .object({
      title: z.string(),
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/),
      durationMinutes: z.number().int().positive().max(480),
    })
    .nullable()
    .default(null),
  senderName: z.string().nullable().default(null),
  confidence: z.number().min(0).max(1),
});

type LlmOutput = z.infer<typeof llmSchema>;

export interface AnalysisContext {
  contacts: Contact[];
  settings: Settings;
  today: string;
}

export interface AnalysisOutcome {
  source: "llm" | "rules";
  provider?: string;
  email: Email;
  tasks: Task[];
  calendarEvents: CalendarEvent[];
}

// ---------------------------------------------------------------------------

function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10));
  const b = Date.UTC(+toIso.slice(0, 4), +toIso.slice(5, 7) - 1, +toIso.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

function findSender(from: string, contacts: Contact[]): Contact | null {
  return contacts.find((c) => c.email.toLowerCase() === from.toLowerCase().trim()) ?? null;
}

function senderClassOf(sender: Contact | null, settings: Settings, llm: LlmOutput | null): SenderClass {
  if (!sender) {
    return llm && llm.category === "cliente" && llm.senderName ? "nuovo_contatto" : "sconosciuto";
  }
  if (sender.role && TOP_ROLE_RE.test(sender.role)) return "vip";
  if (sender.type === "interno") return "interno";
  if (sender.type === "fornitore") return "fornitore";
  if (sender.tier && settings.priority.vipTiers.includes(sender.tier)) return "vip";
  return "standard";
}

function senderLabel(cls: SenderClass, sender: Contact | null, top: boolean): string {
  if (top) return sender?.role ? `Top management (${sender.role})` : "Top management";
  return {
    vip: "Cliente VIP",
    nuovo_contatto: "Nuovo contatto commerciale",
    standard: "Cliente standard",
    fornitore: "Fornitore",
    interno: "Collega interno",
    sconosciuto: "Mittente sconosciuto",
  }[cls];
}

function folderFor(category: EmailCategory, cls: SenderClass, settings: Settings, fallback: string): string {
  const folders = userFolders(settings.folders);
  const pick = (name: string) => (folders.includes(name) ? name : null);
  const byRule =
    category === "newsletter"
      ? pick("Newsletter")
      : cls === "vip"
        ? pick("Clienti VIP")
        : cls === "nuovo_contatto"
          ? pick("Nuovi contatti")
          : category === "fornitore" || cls === "fornitore"
            ? pick("Amministrazione")
            : category === "interno" || cls === "interno"
              ? pick("Interno")
              : pick("Clienti standard");
  return byRule ?? (folders.includes(fallback) ? fallback : folders[0] ?? fallback);
}

function resolveOwnerId(hint: string | null, ctx: AnalysisContext): string {
  const fallback = ctx.settings.mailboxOwnerId;
  if (!hint) return fallback;
  const h = hint.toLowerCase().trim();
  const internals = ctx.contacts.filter((c) => c.type === "interno");
  const match =
    internals.find((c) => c.email.toLowerCase() === h) ??
    internals.find((c) => c.name.toLowerCase() === h) ??
    internals.find((c) => c.name.toLowerCase().split(" ")[0] === h.split(" ")[0]);
  return match?.id ?? fallback;
}

export function scorePriority(args: {
  settings: Settings;
  today: string;
  category: EmailCategory;
  senderClass: SenderClass;
  senderText: string;
  deadlines: EmailDeadline[];
  text: string;
  actionRequested: boolean;
  importance: number | null;
  importanceReason: string | null;
}): { score: number; priority: EmailPriority; factors: PriorityFactor[]; reason: string } {
  const p = { ...DEFAULT_SCORING, ...args.settings.priority };

  if (args.category === "newsletter" || args.category === "spam" || args.category === "phishing") {
    return {
      score: 0,
      priority: "bassa",
      factors: [{ factor: args.category === "newsletter" ? "Newsletter: va nel digest" : "Spam", points: 0 }],
      reason: args.category === "newsletter" ? "Newsletter, nessuna azione richiesta" : "Contenuto indesiderato",
    };
  }

  const factors: PriorityFactor[] = [];
  const senderPts = p.senderPoints[args.senderClass] ?? 0;
  if (senderPts > 0) factors.push({ factor: args.senderText, points: senderPts });

  const nearest = args.deadlines
    .map((d) => daysBetween(args.today, d.date))
    .sort((a, b) => a - b)[0];
  if (nearest !== undefined) {
    if (nearest <= 0) factors.push({ factor: "Scadenza oggi o superata", points: p.deadlinePoints.scaduta_o_oggi });
    else if (nearest <= 2) factors.push({ factor: `Scadenza tra ${nearest} giorni`, points: p.deadlinePoints.entro_2_giorni });
    else if (nearest <= 7) factors.push({ factor: `Scadenza tra ${nearest} giorni`, points: p.deadlinePoints.entro_7_giorni });
  }

  const lower = args.text.toLowerCase();
  const hits = (p.urgentKeywords ?? []).filter((k) => lower.includes(k.toLowerCase()));
  if (hits.length > 0) factors.push({ factor: `Parole di urgenza (${hits.join(", ")})`, points: p.urgentKeywordPoints });

  if (args.actionRequested) factors.push({ factor: "Richiesta di azione", points: p.actionRequestedPoints });

  if (args.importance !== null) {
    const pts = Math.round(args.importance * p.aiMaxPoints);
    if (pts > 0) factors.push({ factor: `Valutazione AI: ${args.importanceReason ?? "importanza"}`, points: pts });
  }

  const score = Math.min(100, factors.reduce((s, f) => s + f.points, 0));
  const priority: EmailPriority = score >= p.thresholds.alta ? "alta" : score >= p.thresholds.media ? "media" : "bassa";
  const reason =
    [...factors]
      .sort((a, b) => b.points - a.points)
      .slice(0, 2)
      .map((f) => f.factor)
      .join(" + ") || "Nessun fattore di urgenza";
  return { score, priority, factors, reason };
}

function buildPrompt(email: Email, ctx: AnalysisContext, sender: Contact | null): string {
  const owner = ctx.contacts.find((c) => c.id === ctx.settings.mailboxOwnerId);
  const team = ctx.contacts
    .filter((c) => c.type === "interno")
    .filter((c, i, arr) => arr.findIndex((x) => x.email === c.email) === i)
    .map((c) => `- ${c.name} (${c.role ?? "team"})`)
    .join("\n");
  const senderInfo = sender
    ? `${sender.name}${sender.role ? `, ${sender.role}` : ""}${sender.company ? `, ${sender.company}` : ""} · tipo ${sender.type}${sender.tier ? ` · ${sender.tier}` : ""}`
    : "mittente sconosciuto";

  return `Sei l'assistente email di ${owner?.name ?? "un manager"}${owner?.role ? ` (${owner.role})` : ""}.
Analizza l'email e rispondi SOLO con un oggetto JSON con questi campi:
{
  "category": "cliente" | "fornitore" | "interno" | "newsletter" | "spam" | "phishing",
  "summary": string,                     // 1-2 frasi in italiano
  "actionRequested": boolean,            // il mittente chiede un'azione concreta?
  "importance": number,                  // 0..1 importanza business
  "importanceReason": string,            // max 8 parole
  "senderIsTopManagement": boolean,      // CEO, direttore, C-level del mittente
  "deadlines": [{ "date": "YYYY-MM-DD", "description": string }],
  "tasks": [{ "title": string, "owner": string | null, "dueDate": "YYYY-MM-DD" | null }],
  "suggestedReply": string | null,       // bozza in italiano firmata ${owner?.name ?? ""}; null per newsletter
  "calendarEvent": { "title": string, "start": "YYYY-MM-DDTHH:mm:ss", "durationMinutes": number } | null,
  "senderName": string | null,         // nome della persona che scrive, se indicato
  "confidence": number                   // 0..1 affidabilità dell'analisi
}
Regole:
- Oggi è ${ctx.today}. Converti date relative ("venerdì", "domani", "entro le 17") in date assolute.
- Newsletter: comunicazioni massive, digest, webinar, promozioni con link di disiscrizione.
- Task: azioni operative concrete (call to action) richieste dall'email. "owner": nome completo di un membro
  del team qui sotto se indicato o deducibile dal ruolo, altrimenti null.
- calendarEvent solo se l'email propone o chiede un incontro/call con data e ora.
- Non inventare informazioni assenti dal testo.

Team interno:
${team}

Mittente: ${email.from} (${senderInfo})
Data ricezione: ${email.date}
Oggetto: ${email.subject}
Allegati: ${email.attachments.map((a) => a.name).join(", ") || "nessuno"}
Testo:
"""
${email.body}
"""`;
}

// ---------------------------------------------------------------------------

/**
 * Analizza l'email e applica i limiti di autonomia:
 * - task creati se autoCreateTasks e confidenza ≥ soglia, altrimenti proposti;
 * - invito confermato se autoAddCalendar e confidenza ≥ soglia, altrimenti bozza;
 * - newsletter archiviata se autoArchiveNewsletter e confidenza ≥ soglia.
 */
export async function analyzeEmailWithAi(email: Email, ctx: AnalysisContext): Promise<AnalysisOutcome> {
  const sender = findSender(email.from, ctx.contacts);
  const llmResult = await generateStructuredJson<LlmOutput>(
    buildPrompt(email, ctx, sender),
    llmSchema as unknown as z.ZodType<LlmOutput>,
    ctx.settings.ai ?? null
  );
  const providerLabel = llmResult ? `${llmResult.provider} · ${llmResult.model}` : undefined;
  const llm = llmResult?.data ?? null;

  // Spam e phishing restano di competenza del filtro dedicato (mailbox.ts).
  const category: EmailCategory =
    llm && llm.category !== "spam" && llm.category !== "phishing" ? llm.category : email.ai.category;
  const isNewsletter = category === "newsletter";
  const cls = senderClassOf(sender, ctx.settings, llm);
  const top = Boolean((sender?.role && TOP_ROLE_RE.test(sender.role)) || llm?.senderIsTopManagement);
  const senderClass: SenderClass = top ? "vip" : cls;

  const deadlines = isNewsletter ? [] : llm?.deadlines ?? email.ai.deadlines;
  const scored = scorePriority({
    settings: ctx.settings,
    today: ctx.today,
    category,
    senderClass,
    senderText: senderLabel(senderClass, sender, top),
    deadlines,
    text: `${email.subject}\n${email.body}`,
    actionRequested: llm?.actionRequested ?? deadlines.length > 0,
    importance: llm?.importance ?? null,
    importanceReason: llm?.importanceReason ?? null,
  });

  const { autonomy } = ctx.settings;
  const confidence = llm?.confidence ?? email.ai.confidence;
  const confident = confidence >= autonomy.minConfidenceForAutoAction;
  const stamp = Date.now();

  const proposed: SuggestedTask[] =
    llm && !isNewsletter
      ? llm.tasks.map((t) => ({
          title: t.title,
          ownerId: resolveOwnerId(t.owner, ctx),
          dueDate: t.dueDate ?? deadlines[0]?.date ?? ctx.today,
          priority: scored.priority,
        }))
      : [];
  const autoTasks = autonomy.autoCreateTasks && confident;
  const tasks: Task[] = autoTasks
    ? proposed.map((t, i) => ({ id: `t-ai-${email.id}-${stamp}-${i}`, emailId: email.id, done: false, ...t }))
    : [];

  const draft = isNewsletter ? null : llm ? llm.calendarEvent : email.ai.calendarEvent;
  const ownerName = ctx.contacts.find((c) => c.id === ctx.settings.mailboxOwnerId)?.name ?? "Io";
  const calendarEvents: CalendarEvent[] =
    draft && llm
      ? [
          {
            id: `cal-ai-${email.id}-${stamp}`,
            emailId: email.id,
            title: draft.title,
            start: draft.start,
            durationMinutes: draft.durationMinutes,
            participants: [ownerName, sender?.name ?? llm.senderName ?? email.from],
            status: autonomy.autoAddCalendar && confident ? "confirmed" : "draft",
            location: "Da confermare",
          },
        ]
      : [];

  const archiveNewsletter = isNewsletter && autonomy.autoArchiveNewsletter && confident;

  const analyzed: Email = {
    ...email,
    status: archiveNewsletter ? "archiviata" : email.status,
    ai: {
      ...email.ai,
      category,
      isNewsletter,
      folder: folderFor(category, senderClass, ctx.settings, email.ai.folder),
      priority: scored.priority,
      priorityReason: scored.reason,
      priorityScore: scored.score,
      priorityFactors: scored.factors,
      summary: llm?.summary ?? email.ai.summary,
      deadlines,
      taskIds: [...email.ai.taskIds, ...tasks.map((t) => t.id)],
      suggestedTasks: autoTasks ? [] : proposed,
      suggestedReply: isNewsletter ? null : llm ? llm.suggestedReply : email.ai.suggestedReply,
      calendarEvent: draft,
      confidence,
      analysisSource: llm ? "llm" : "rules",
      analysisProvider: providerLabel,
      analyzedAt: new Date().toISOString(),
    },
  };

  return { source: llm ? "llm" : "rules", provider: providerLabel, email: analyzed, tasks, calendarEvents };
}
