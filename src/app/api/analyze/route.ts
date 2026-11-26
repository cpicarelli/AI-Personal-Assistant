import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeAndPersist } from "@/lib/analysis-runner";
import { readJsonFile } from "@/lib/db";
import type { Email } from "@/types";

const requestSchema = z.object({ emailId: z.string().min(1) });

/**
 * POST /api/analyze  { emailId }
 * (Ri)analizza con l'AI un'email salvata: categoria, priorità con fattori (VIP / CEO,
 * scadenze, urgenza), task con owner, scadenze, bozza di risposta e d'invito.
 */
export async function POST(req: NextRequest) {
  const parsed = requestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Specificare emailId" }, { status: 400 });
  }

  const emails = await readJsonFile<Email[]>("emails.json");
  const email = emails.find((e) => e.id === parsed.data.emailId);
  if (!email) {
    return NextResponse.json({ error: "Email non trovata" }, { status: 404 });
  }
  if (email.ai.isSpam || email.status === "eliminata") {
    return NextResponse.json({ error: "Email in Spam o nel cestino" }, { status: 409 });
  }

  try {
    const result = await analyzeAndPersist(email);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[analyze]", err);
    return NextResponse.json({ error: "Errore analisi" }, { status: 500 });
  }
}
