import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readJsonFile, writeJsonFile } from "@/lib/db";
import type { Settings } from "@/types";

const autonomySchema = z.object({
  autoArchiveNewsletter: z.boolean(),
  autoMoveSpam: z.boolean(),
  autoCreateTasks: z.boolean(),
  autoSendReply: z.boolean(),
  autoAddCalendar: z.boolean(),
  autoSendReminders: z.boolean().optional(),
  minConfidenceForAutoAction: z.number().min(0.5).max(1),
});

export async function GET() {
  const settings = await readJsonFile<Settings>("settings.json");
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = autonomySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parametri di autonomia non validi", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const current = await readJsonFile<Settings>("settings.json");
    const updated: Settings = { ...current, autonomy: parsed.data };
    await writeJsonFile("settings.json", updated);

    return NextResponse.json({
      autonomy: parsed.data,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
