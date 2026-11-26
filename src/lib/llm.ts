import { z } from "zod";

export type LlmProvider = "gemini" | "groq";

export interface LlmJsonResult<T> {
  provider: LlmProvider;
  model: string;
  data: T;
}

/** Modello scelto dall'utente in Impostazioni (null = predefiniti da .env). */
export interface LlmSelection {
  provider: LlmProvider;
  model: string;
}

export interface ModelOption {
  provider: LlmProvider;
  id: string;
  label: string;
  note?: string;
}

const REQUEST_TIMEOUT_MS = 20_000;

/** Modelli utilizzabili con il piano gratuito dei due provider (elenco di riserva). */
export const FREE_MODELS: ModelOption[] = [
  { provider: "gemini", id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", note: "Consigliato · free tier" },
  { provider: "gemini", id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite", note: "Più veloce · free tier" },
  { provider: "groq", id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", note: "Groq free tier" },
  { provider: "groq", id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", note: "Groq free tier" },
  { provider: "groq", id: "openai/gpt-oss-20b", label: "GPT-OSS 20B", note: "Groq free tier · veloce" },
  { provider: "groq", id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant", note: "Groq free tier · rapidissimo" },
];

const DEFAULT_MODEL: Record<LlmProvider, string> = {
  gemini: "gemini-2.5-flash",
  groq: "openai/gpt-oss-120b",
};

const MODEL_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._\-/]{1,100}$/;

export function isValidSelection(value: unknown): value is LlmSelection {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    (v.provider === "gemini" || v.provider === "groq") &&
    typeof v.model === "string" &&
    MODEL_ID_RE.test(v.model)
  );
}

function geminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || process.env.LLM_API_KEY?.trim() || undefined;
}

function groqKey(): string | undefined {
  return process.env.GROQ_API_KEY?.trim() || undefined;
}

/** Una chiave "segnaposto" copiata da .env.example non conta come configurata. */
function isRealKey(key: string | undefined): key is string {
  return Boolean(key) && !/^your_|_here$/i.test(key!);
}

export function providerStatus(): Record<LlmProvider, boolean> {
  return { gemini: isRealKey(geminiKey()), groq: isRealKey(groqKey()) };
}

export function envDefaultModel(provider: LlmProvider): string {
  const env = provider === "gemini" ? process.env.GEMINI_MODEL : process.env.GROQ_MODEL;
  const trimmed = env?.trim();
  return trimmed && MODEL_ID_RE.test(trimmed) ? trimmed : DEFAULT_MODEL[provider];
}

/**
 * Extracts a JSON object/array from raw LLM text (optionally wrapped in
 * markdown code fences or surrounding prose) and validates it with Zod.
 */
function parseAndValidate<T>(rawText: string, schema: z.ZodType<T>): T | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const candidates = [cleaned];
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(cleaned.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      const validated = schema.safeParse(parsed);
      if (validated.success) return validated.data;
    } catch {
      // Try next candidate
    }
  }

  return null;
}

async function callGemini(prompt: string, model: string): Promise<string | null> {
  const apiKey = geminiKey();
  if (!isRealKey(apiKey)) return null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    }
  );

  if (!response.ok) {
    console.warn(`[llm] Gemini (${model}) HTTP ${response.status}`);
    return null;
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

async function callGroq(prompt: string, model: string): Promise<string | null> {
  const apiKey = groqKey();
  if (!isRealKey(apiKey)) return null;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    console.warn(`[llm] Groq (${model}) HTTP ${response.status}`);
    return null;
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content ?? null;
}

const CALLERS: Record<LlmProvider, (p: string, m: string) => Promise<string | null>> = {
  gemini: callGemini,
  groq: callGroq,
};

/**
 * Ordine dei tentativi: il modello scelto in Impostazioni, poi il provider
 * predefinito (LLM_PROVIDER) e infine l'altro, ciascuno col suo modello da .env.
 */
function getAttempts(selection?: LlmSelection | null): LlmSelection[] {
  const preferred = process.env.LLM_PROVIDER?.trim().toLowerCase() === "groq" ? "groq" : "gemini";
  const other: LlmProvider = preferred === "gemini" ? "groq" : "gemini";
  const attempts: LlmSelection[] = [];
  if (isValidSelection(selection)) attempts.push(selection);
  for (const provider of [preferred, other] as LlmProvider[]) {
    const model = envDefaultModel(provider);
    if (!attempts.some((a) => a.provider === provider && a.model === model)) {
      attempts.push({ provider, model });
    }
  }
  return attempts;
}

/**
 * Generates and validates a structured JSON response, trying the selected
 * model first and falling back to the configured providers.
 */
export async function generateStructuredJson<T>(
  prompt: string,
  schema: z.ZodType<T>,
  selection?: LlmSelection | null
): Promise<LlmJsonResult<T> | null> {
  for (const attempt of getAttempts(selection)) {
    try {
      const text = await CALLERS[attempt.provider](prompt, attempt.model);
      if (!text) continue;
      const validated = parseAndValidate(text, schema);
      if (validated) {
        return { provider: attempt.provider, model: attempt.model, data: validated };
      }
      console.warn(`[llm] ${attempt.provider}/${attempt.model} output failed schema validation`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      console.warn(`[llm] ${attempt.provider}/${attempt.model} request failed: ${message}`);
    }
  }

  return null;
}

/**
 * Modelli selezionabili: per ogni provider con chiave valida l'elenco viene letto
 * dall'API (solo quelli presenti nel catalogo free); altrimenti si usa il catalogo.
 */
export async function listSelectableModels(): Promise<
  Array<ModelOption & { available: boolean | null }>
> {
  const status = providerStatus();

  const liveIds = async (provider: LlmProvider): Promise<Set<string> | null> => {
    if (!status[provider]) return null;
    try {
      if (provider === "gemini") {
        const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
          headers: { "x-goog-api-key": geminiKey()! },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { models?: Array<{ name: string }> };
        return new Set((data.models ?? []).map((m) => m.name.replace(/^models\//, "")));
      }
      const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${groqKey()!}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { data?: Array<{ id: string }> };
      return new Set((data.data ?? []).map((m) => m.id));
    } catch {
      return null;
    }
  };

  const [geminiIds, groqIds] = await Promise.all([liveIds("gemini"), liveIds("groq")]);
  const live: Record<LlmProvider, Set<string> | null> = { gemini: geminiIds, groq: groqIds };

  return FREE_MODELS.map((m) => ({
    ...m,
    // true/false = verificato sull'API; null = non verificabile (chiave assente o errore)
    available: live[m.provider] ? live[m.provider]!.has(m.id) : null,
  }));
}
