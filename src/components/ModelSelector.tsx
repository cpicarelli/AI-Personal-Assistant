"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Cpu, Loader2 } from "lucide-react";
import { useStandByMe } from "@/context/StandByMeContext";

type Provider = "gemini" | "groq";

interface ModelsResponse {
  providers: Record<Provider, boolean>;
  defaults: { provider: Provider; gemini: string; groq: string };
  models: Array<{
    provider: Provider;
    id: string;
    label: string;
    note?: string;
    available: boolean | null;
  }>;
}

const PROVIDER_LABEL: Record<Provider, string> = { gemini: "Google Gemini", groq: "Groq" };
const DEFAULT_VALUE = "__default__";

/** Impostazioni → scelta del modello AI (Gemini o Groq, versioni free). */
export function ModelSelector() {
  const { settings, updateAiModel } = useStandByMe();
  const [data, setData] = useState<ModelsResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/models", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((json: ModelsResponse) => !cancelled && setData(json))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const selection = settings.ai ?? null;
  const value = selection ? `${selection.provider}|${selection.model}` : DEFAULT_VALUE;
  const activeProvider: Provider = selection?.provider ?? data?.defaults.provider ?? "gemini";
  const activeModel = selection?.model ?? (data ? data.defaults[activeProvider] : "");
  const keyMissing = data ? !data.providers[activeProvider] : false;
  const noKeysAtAll = data ? !data.providers.gemini && !data.providers.groq : false;

  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex items-center gap-2">
        <Cpu className="h-4 w-4 text-[#4F46E5]" />
        <h2 className="text-sm font-semibold text-[#0F172A]">Modello AI</h2>
      </div>
      <p className="mt-1 text-xs text-[#64748B]">
        Usato per analisi email (priorità, task, scadenze, bozze) e chat. Se il modello scelto non
        risponde, si passa automaticamente all&apos;altro provider.
      </p>

      {!data && !error && (
        <p className="mt-3 inline-flex items-center gap-2 text-xs text-[#64748B]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Caricamento modelli…
        </p>
      )}
      {error && <p className="mt-3 text-xs text-[#DC2626]">Impossibile caricare i modelli.</p>}

      {data && (
        <div className="mt-3 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            {(["gemini", "groq"] as Provider[]).map((p) => (
              <span
                key={p}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  data.providers[p] ? "bg-green-50 text-[#16A34A]" : "bg-slate-100 text-[#64748B]"
                }`}
              >
                {data.providers[p] ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                {PROVIDER_LABEL[p]}: {data.providers[p] ? "chiave configurata" : "chiave mancante"}
              </span>
            ))}
          </div>

          <select
            aria-label="Modello AI"
            value={value}
            onChange={(e) => {
              if (e.target.value === DEFAULT_VALUE) return updateAiModel(null);
              const [provider, ...rest] = e.target.value.split("|");
              updateAiModel({ provider: provider as Provider, model: rest.join("|") });
            }}
            className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value={DEFAULT_VALUE}>
              Predefinito da .env ({PROVIDER_LABEL[data.defaults.provider]} · {data.defaults[data.defaults.provider]})
            </option>
            {(["gemini", "groq"] as Provider[]).map((p) => (
              <optgroup key={p} label={`${PROVIDER_LABEL[p]}${data.providers[p] ? "" : " (chiave mancante)"}`}>
                {data.models
                  .filter((m) => m.provider === p)
                  .map((m) => (
                    <option key={m.id} value={`${p}|${m.id}`} disabled={m.available === false}>
                      {m.label} · {m.id}
                      {m.note ? ` — ${m.note}` : ""}
                      {m.available === false ? " (non disponibile)" : ""}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>

          <p className="text-[11px] text-[#64748B]">
            In uso: <strong className="text-[#0F172A]">{PROVIDER_LABEL[activeProvider]} · {activeModel}</strong>
          </p>

          {(keyMissing || noKeysAtAll) && (
            <p className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {noKeysAtAll
                ? "Nessuna chiave AI in .env.local: l'analisi usa solo le regole locali. Aggiungi GEMINI_API_KEY o GROQ_API_KEY e riavvia il server."
                : `Chiave ${PROVIDER_LABEL[activeProvider]} mancante: verrà usato l'altro provider se configurato.`}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
