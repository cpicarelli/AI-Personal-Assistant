import { NextRequest, NextResponse } from "next/server";
import { readJsonFile, writeJsonFile } from "@/lib/db";
import { isValidSelection } from "@/lib/llm";
import { userFolders } from "@/lib/mailbox";
import type { Settings } from "@/types";

export async function GET() {
  const settings = await readJsonFile<Settings>("settings.json");
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  try {
    const partial = (await req.json()) as Partial<Settings>;
    const current = await readJsonFile<Settings>("settings.json");
    const updated: Settings = {
      ...current,
      ...partial,
      autonomy: partial.autonomy
        ? { ...current.autonomy, ...partial.autonomy }
        : current.autonomy,
      privacy: partial.privacy
        ? { ...current.privacy, ...partial.privacy }
        : current.privacy,
      googleCalendar: partial.googleCalendar
        ? { ...current.googleCalendar, ...partial.googleCalendar }
        : current.googleCalendar,
      ai:
        partial.ai === undefined
          ? current.ai ?? null
          : isValidSelection(partial.ai)
            ? { provider: partial.ai.provider, model: partial.ai.model }
            : null,
      // Spam e Cestino sono sezioni di sistema, non raggruppamenti.
      folders: userFolders(Array.isArray(partial.folders) ? partial.folders : current.folders),
    };
    await writeJsonFile("settings.json", updated);
    return NextResponse.json({ settings: updated });
  } catch {
    return NextResponse.json(
      { error: "Errore salvataggio impostazioni" },
      { status: 500 }
    );
  }
}
