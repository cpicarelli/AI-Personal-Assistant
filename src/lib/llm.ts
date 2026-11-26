import { z } from "zod";

export type LlmProvider = "gemini" | "groq";

export interface LlmJsonResult<T> {
  provider: LlmProvider;
  data: T;
}

const REQUEST_TIMEOUT_MS = 15_000;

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

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.LLM_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!response.ok) {
    console.warn(`[llm] Gemini (${model}) HTTP ${response.status}`);
    return null;
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

async function callGroq(prompt: string): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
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
      }),
    }
  );

  if (!response.ok) {
    console.warn(`[llm] Groq (${model}) HTTP ${response.status}`);
    return null;
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content ?? null;
}

function getProviderOrder(): Array<{
  provider: LlmProvider;
  run: (p: string) => Promise<string | null>;
}> {
  const preferred = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const gemini = { provider: "gemini" as const, run: callGemini };
  const groq = { provider: "groq" as const, run: callGroq };
  return preferred === "groq" ? [groq, gemini] : [gemini, groq];
}

/**
 * Generates and validates a structured JSON response across configured
 * providers (LLM_PROVIDER selects primary, falling back to the other).
 */
export async function generateStructuredJson<T>(
  prompt: string,
  schema: z.ZodType<T>
): Promise<LlmJsonResult<T> | null> {
  for (const attempt of getProviderOrder()) {
    try {
      const text = await attempt.run(prompt);
      if (!text) continue;
      const validated = parseAndValidate(text, schema);
      if (validated) {
        return { provider: attempt.provider, data: validated };
      }
      console.warn(`[llm] ${attempt.provider} output failed schema validation`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      console.warn(`[llm] ${attempt.provider} request failed: ${message}`);
    }
  }

  return null;
}
