import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateLocalChatResponse } from "@/lib/ai-fallback";
import { readFullState } from "@/lib/db";
import { generateStructuredJson } from "@/lib/llm";

const chatRequestSchema = z.object({
  message: z.string().min(1),
  emails: z.array(z.any()).optional(),
  tasks: z.array(z.any()).optional(),
  contacts: z.array(z.any()).optional(),
  settings: z.any().optional(),
  activeContext: z
    .object({
      route: z.string(),
      screenName: z.string(),
      selectedEmailId: z.string().nullable().optional(),
      selectedDate: z.string().nullable().optional(),
    })
    .optional(),
});

const llmChatOutputSchema = z.object({
  reply: z.string(),
  citedEmailIds: z.array(z.string()).default([]),
  citedTaskIds: z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = chatRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Messaggio non valido" },
        { status: 400 }
      );
    }

    const db = await readFullState();
    const emails = parsed.data.emails ?? db.emails;
    const tasks = parsed.data.tasks ?? db.tasks;
    const contacts = parsed.data.contacts ?? db.contacts;
    const settings = parsed.data.settings ?? db.settings;
    const activeContext = parsed.data.activeContext;

    const contextSummary = emails.map((e: (typeof db.emails)[number]) => ({
      id: e.id,
      from: e.from,
      subject: e.subject,
      status: e.status,
      priority: e.ai?.priority,
      summary: e.ai?.summary,
      deadlines: e.ai?.deadlines,
    }));

    const screenInfo = activeContext
      ? `Schermata attiva: ${activeContext.screenName} (${activeContext.route})${activeContext.selectedEmailId ? `, Email selezionata: ${activeContext.selectedEmailId}` : ""}${activeContext.selectedDate ? `, Data selezionata: ${activeContext.selectedDate}` : ""}.`
      : "";

    const llmResult = await generateStructuredJson(
      `Sei Mailgic, l'assistente AI personale di Marco Bianchi (DRAFT PUNK). Rispondi in italiano chiaro e conciso usando SOLO i dati forniti. Restituisci JSON {"reply": string, "citedEmailIds": string[], "citedTaskIds": string[]}.
Oggi: ${settings.demoToday}
${screenInfo}
Email: ${JSON.stringify(contextSummary)}
Task: ${JSON.stringify(tasks)}
Domanda utente: ${parsed.data.message}`,
      llmChatOutputSchema,
      settings?.ai ?? null
    );

    if (llmResult) {
      return NextResponse.json({
        source: "llm",
        provider: `${llmResult.provider} · ${llmResult.model}`,
        ...llmResult.data,
      });
    }

    const local = generateLocalChatResponse(
      parsed.data.message,
      emails,
      tasks,
      contacts,
      settings
    );

    return NextResponse.json({
      source: "local_fallback",
      ...local,
    });
  } catch {
    return NextResponse.json(
      { error: "Errore elaborazione chat" },
      { status: 500 }
    );
  }
}
