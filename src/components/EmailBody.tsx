"use client";

import React from "react";

/**
 * Impagina il testo di un'email come in un client di posta:
 * saluto iniziale, paragrafi leggibili, firma separata, e in evidenza
 * scadenze, orari, importi e link.
 */

const GREETING_RE =
  /^\s*((?:ciao|buongiorno|buonasera|salve|gentile|gentili|egregio|egregia|caro|cara|cari|hi|hello|dear)\b[^,\n!]{0,60}[,!])\s*/i;

const CLOSING_RE =
  /(?:^|[\n.!?]\s*)(grazie|cordiali saluti|distinti saluti|un saluto|un caro saluto|saluti|a presto|buona giornata|best regards|regards|thanks)\b/gi;

/** Inizio della chiusura/firma: la prima formula di saluto negli ultimi 120 caratteri. */
function findClosingStart(text: string): number {
  for (const m of text.matchAll(CLOSING_RE)) {
    const start = (m.index ?? 0) + m[0].length - m[1].length;
    if (start > 20 && text.length - start <= 120) return start;
  }
  return -1;
}

const HIGHLIGHT_RE = new RegExp(
  [
    // link
    String.raw`https?:\/\/[^\s)]+`,
    // importi
    String.raw`(?:€\s?\d[\d.,]*|\d[\d.,]*\s?(?:€|euro\b))`,
    // orari
    String.raw`\b(?:entro\s+le\s+|alle\s+(?:ore\s+)?|ore\s+)\d{1,2}(?:[:.]\d{2})?\b`,
    // date: "entro venerdì 28", "25 novembre", "28/11", "entro domani"
    String.raw`\b(?:entro\s+(?:il\s+)?)?(?:(?:lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica)\s+)?\d{1,2}\s+(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\b`,
    String.raw`\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b`,
    String.raw`\bentro\s+(?:il\s+)?(?:lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica|domani|oggi|stasera|fine\s+giornata|fine\s+settimana)(?:\s+\d{1,2})?(?:\s+mattina|\s+pomeriggio|\s+sera)?\b`,
    String.raw`\b(?:domani|oggi)\s+(?:mattina|pomeriggio|sera)\b`,
    // parole di urgenza
    String.raw`\b(?:urgente|urgentemente|bloccante|asap|immediatamente)\b`,
  ].join("|"),
  "gi"
);

function classify(token: string): "link" | "money" | "urgent" | "date" {
  if (/^https?:\/\//i.test(token)) return "link";
  if (/€|euro/i.test(token)) return "money";
  if (/^(urgente|urgentemente|bloccante|asap|immediatamente)$/i.test(token)) return "urgent";
  return "date";
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(HIGHLIGHT_RE)) {
    const start = m.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    const token = m[0];
    const kind = classify(token);
    const key = `${keyPrefix}-${start}`;
    if (kind === "link") {
      out.push(
        <a
          key={key}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium text-[#4F46E5] underline underline-offset-2"
        >
          {token}
        </a>
      );
    } else {
      out.push(
        <mark
          key={key}
          className={`rounded px-1 py-0.5 font-medium ${
            kind === "urgent"
              ? "bg-red-50 text-[#DC2626]"
              : kind === "money"
                ? "bg-green-50 text-[#16A34A]"
                : "bg-amber-50 text-amber-800"
          }`}
        >
          {token}
        </mark>
      );
    }
    last = start + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Divide un testo senza a capo in paragrafi di ~2 frasi. */
function toParagraphs(text: string): string[] {
  const explicit = text
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (explicit.length > 1) return explicit;

  const sentences = text.match(/[^.!?]+(?:[.!?]+|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const paragraphs: string[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    paragraphs.push(sentences.slice(i, i + 2).join(" "));
  }
  return paragraphs;
}

export function EmailBody({ body }: { body: string }) {
  let rest = body.replace(/\r\n/g, "\n").trim();

  let greeting: string | null = null;
  const g = rest.match(GREETING_RE);
  if (g) {
    greeting = g[1].trim();
    rest = rest.slice(g[0].length).trim();
  }

  let closing: string | null = null;
  const closingStart = findClosingStart(rest);
  if (closingStart > 0) {
    closing = rest.slice(closingStart).trim();
    rest = rest.slice(0, closingStart).trim();
  }

  // La firma: "Grazie, Luca" → "Grazie," + "Luca"
  const closingLines = closing
    ? closing
        .replace(/^([^,\n]+,)\s*(?=\S)/, "$1\n")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  const paragraphs = toParagraphs(rest);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-[#0F172A]">
      {greeting && <p className="font-medium">{greeting}</p>}

      {paragraphs.map((p, i) => {
        const isBullet = /^\s*(?:[-•*]|\d+[.)])\s+/.test(p);
        return isBullet ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {p
              .split(/\n/)
              .map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, ""))
              .map((l, j) => (
                <li key={j}>{renderInline(l, `p${i}-${j}`)}</li>
              ))}
          </ul>
        ) : (
          <p key={i}>{renderInline(p, `p${i}`)}</p>
        );
      })}

      {closingLines.length > 0 && (
        <div className="border-t border-[#E2E8F0] pt-2.5 text-[#64748B]">
          {closingLines.map((l, i) => (
            <p key={i} className={i === closingLines.length - 1 && closingLines.length > 1 ? "font-medium text-[#0F172A]" : ""}>
              {l}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
