"use client";

import React from "react";
import {
  Calendar,
  Crown,
  Lock,
  Sliders,
  Users,
} from "lucide-react";
import { ModelSelector } from "@/components/ModelSelector";
import { useStandByMe } from "@/context/StandByMeContext";
import type { AutonomySettings } from "@/types";

const AUTONOMY_ROWS: {
  key: keyof Omit<AutonomySettings, "minConfidenceForAutoAction">;
  label: string;
  description: string;
}[] = [
  {
    key: "autoArchiveNewsletter",
    label: "Archivia newsletter automaticamente",
    description: "Sposta i digest informativi fuori dalla posta prioritaria.",
  },
  {
    key: "autoMoveSpam",
    label: "Filtra spam e phishing",
    description: "Isola automaticamente i domini sospetti o bloccati.",
  },
  {
    key: "autoCreateTasks",
    label: "Estrai task dai thread",
    description: "Genera azioni e scadenze dalle email operative.",
  },
  {
    key: "autoSendReply",
    label: "Invio diretto risposte AI",
    description: "Se disattivato, prepara sempre la bozza per tua conferma.",
  },
  {
    key: "autoAddCalendar",
    label: "Conferma automatica meeting",
    description: "Se disattivato, gli inviti restano in stato bozza.",
  },
  {
    key: "autoSendReminders",
    label: "Solleciti automatici",
    description:
      "Invia da solo un sollecito agli owner di task e scadenze superate (al massimo uno ogni 24 ore).",
  },
];

export default function ImpostazioniPage() {
  const {
    settings,
    contacts,
    updateAutonomy,
    updatePrivacy,
    toggleContactTier,
    toggleGoogleCalendar,
  } = useStandByMe();

  const { autonomy, privacy, googleCalendar } = settings;

  const toggleAutonomyKey = (
    key: keyof Omit<AutonomySettings, "minConfidenceForAutoAction">
  ) => {
    updateAutonomy({
      ...autonomy,
      [key]: !autonomy[key],
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#0F172A]">
          Impostazioni
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Autonomia dell&apos;assistente, contatti VIP e preferenze essenziali
        </p>
      </header>

      {/* 1. Autonomia Agente */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#4F46E5]" />
          <h2 className="text-base font-semibold text-[#0F172A]">
            Autonomia dell&apos;Agente
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#E2E8F0]">
          {AUTONOMY_ROWS.map((row) => {
            const enabled = autonomy[row.key];
            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">
                    {row.label}
                  </p>
                  <p className="text-xs text-[#64748B]">{row.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleAutonomyKey(row.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    enabled ? "bg-[#4F46E5]" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      enabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modello AI */}
      <ModelSelector />

      {/* 2. Contatti VIP */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#4F46E5]" />
          <h2 className="text-base font-semibold text-[#0F172A]">
            Contatti VIP
          </h2>
        </div>

        <div className="mt-3 divide-y divide-[#E2E8F0]">
          {contacts
            .filter((c) => c.id !== settings.mailboxOwnerId)
            .map((contact) => {
              const isVip = contact.tier === "vip";
              return (
                <div
                  key={contact.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0F172A]">
                      {contact.name}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {contact.company ?? contact.type} · {contact.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleContactTier(contact.id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
                      isVip
                        ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                        : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <Crown className="h-3 w-3" />
                    {isVip ? "VIP" : "Standard"}
                  </button>
                </div>
              );
            })}
        </div>
      </section>

      {/* 3. Privacy & Integrazioni */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#14B8A6]" />
          <h2 className="text-base font-semibold text-[#0F172A]">
            Privacy e Integrazioni
          </h2>
        </div>

        <div className="mt-4 divide-y divide-[#E2E8F0]">
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium text-[#0F172A]">
                Mascheramento dati sensibili
              </p>
              <p className="text-xs text-[#64748B]">
                Oscura IBAN e contatti privati prima dell&apos;analisi AI (
                {privacy.dataRegion}).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={privacy.maskPersonalData}
              onClick={() =>
                updatePrivacy({
                  ...privacy,
                  maskPersonalData: !privacy.maskPersonalData,
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                privacy.maskPersonalData ? "bg-[#14B8A6]" : "bg-slate-200"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  privacy.maskPersonalData ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-[#4F46E5]" />
              <div>
                <p className="text-sm font-medium text-[#0F172A]">
                  Google Calendar
                </p>
                <p className="text-xs text-[#64748B]">
                  {googleCalendar?.connected
                    ? `Collegato (${googleCalendar.accountEmail})`
                    : "Non collegato"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleGoogleCalendar()}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                googleCalendar?.connected
                  ? "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
                  : "bg-[#4F46E5] text-white hover:bg-[#3730A3]"
              }`}
            >
              {googleCalendar?.connected ? "Scollega" : "Collega"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
