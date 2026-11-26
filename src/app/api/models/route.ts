import { NextResponse } from "next/server";
import { envDefaultModel, listSelectableModels, providerStatus } from "@/lib/llm";

/**
 * GET /api/models
 * Modelli free selezionabili (Gemini e Groq), con lo stato delle chiavi e i
 * predefiniti da .env.local. Nessuna chiave viene mai restituita.
 */
export async function GET() {
  const models = await listSelectableModels();
  const preferred = process.env.LLM_PROVIDER?.trim().toLowerCase() === "groq" ? "groq" : "gemini";
  return NextResponse.json({
    providers: providerStatus(),
    defaults: {
      provider: preferred,
      gemini: envDefaultModel("gemini"),
      groq: envDefaultModel("groq"),
    },
    models,
  });
}
