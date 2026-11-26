import type { Contact, Email, EmailCategory, Settings } from "@/types";

/**
 * Regole condivise (client e server) per le sezioni di sistema della posta:
 * Spam e Cestino non sono raggruppamenti personalizzabili.
 */

export const SPAM_SECTION = "Spam";
export const TRASH_SECTION = "Cestino";
export const RESERVED_SECTION_NAMES = [SPAM_SECTION, TRASH_SECTION, "Tutte"];

/** Giorni dopo i quali un'email nel cestino viene eliminata definitivamente. */
export const TRASH_RETENTION_DAYS = 30;

export function isInTrash(email: Email): boolean {
  return email.status === "eliminata";
}

export function isSpamEmail(email: Email): boolean {
  return !isInTrash(email) && email.ai.isSpam;
}

export function isReservedSectionName(name: string): boolean {
  const n = name.trim().toLowerCase();
  return RESERVED_SECTION_NAMES.some((r) => r.toLowerCase() === n);
}

/** Raggruppamenti personalizzati, senza le sezioni di sistema (compatibilità con dati vecchi). */
export function userFolders(folders: string[]): string[] {
  return folders.filter((f) => !isReservedSectionName(f));
}

export function trashExpiresAt(email: Email): Date | null {
  if (!email.deletedAt) return null;
  const d = new Date(email.deletedAt);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + TRASH_RETENTION_DAYS);
  return d;
}

export function isTrashExpired(email: Email, now = new Date()): boolean {
  const exp = trashExpiresAt(email);
  return isInTrash(email) && exp !== null && exp <= now;
}

// ---------------------------------------------------------------------------
// Rilevamento spam e phishing (regole trasparenti)
// ---------------------------------------------------------------------------

export interface SpamVerdict {
  isSpam: boolean;
  category: Extract<EmailCategory, "spam" | "phishing"> | null;
  /** 0..1: affidabilità del giudizio. */
  confidence: number;
  reasons: string[];
}

const CREDENTIAL_HINTS = [
  "credenziali",
  "password",
  "verifica il tuo account",
  "conferma il tuo account",
  "blocco dell'account",
  "account sospeso",
  "inserisci i tuoi dati",
  "dati della carta",
];

const SPAM_HINTS = [
  "hai vinto",
  "vincitore",
  "premio",
  "gratis",
  "clicca qui",
  "offerta esclusiva",
  "ultima possibilità",
  "riscatta",
  "buono regalo",
  "guadagna",
  "100% garantito",
  "solo per oggi",
  "congratulazioni",
];

function domainOf(address: string): string {
  return address.split("@")[1]?.toLowerCase().trim() ?? "";
}

function matchesDomain(domain: string, list: string[]): boolean {
  return list.some((d) => {
    const x = d.toLowerCase().trim();
    return domain === x || domain.endsWith(`.${x}`);
  });
}

/** Dominio che contiene il nome di un dominio fidato senza esserlo (es. draftpunk-security.co). */
function lookalikeOf(domain: string, trusted: string[]): string | null {
  if (!domain || matchesDomain(domain, trusted)) return null;
  for (const t of trusted) {
    const base = t.toLowerCase().split(".")[0];
    if (base.length >= 4 && domain.includes(base)) return t;
  }
  return null;
}

function normalizeKeywords(defaults: string[], extra: string[] | undefined): string[] {
  return [...new Set([...defaults, ...(extra ?? [])].map((k) => k.toLowerCase().trim()).filter(Boolean))];
}

export function detectSpam(
  email: Pick<Email, "from" | "subject" | "body"> & { ai?: Pick<Email["ai"], "isNewsletter"> },
  settings: Pick<Settings, "filters">,
  contacts: Contact[]
): SpamVerdict {
  const domain = domainOf(email.from);
  const known = contacts.some((c) => c.email.toLowerCase() === email.from.toLowerCase());
  const trusted = matchesDomain(domain, settings.filters.trustedDomains);
  const text = `${email.subject}\n${email.body}`.toLowerCase();
  const reasons: string[] = [];

  if (matchesDomain(domain, settings.filters.blockedDomains)) {
    return {
      isSpam: true,
      category: "spam",
      confidence: 0.99,
      reasons: [`Dominio bloccato nelle impostazioni (${domain})`],
    };
  }

  // Un mittente noto o un dominio fidato non viene mai marcato in automatico.
  if (known || trusted) {
    return { isSpam: false, category: null, confidence: 0.9, reasons: [] };
  }

  const imitated = lookalikeOf(domain, settings.filters.trustedDomains);
  const credentialHits = normalizeKeywords(CREDENTIAL_HINTS, settings.filters.phishingKeywords).filter(
    (h) => text.includes(h)
  );
  if (imitated) {
    reasons.push(`Il dominio ${domain} imita il dominio fidato ${imitated}`);
  }
  if (credentialHits.length > 0) {
    reasons.push(`Richiesta di dati sensibili (${credentialHits.slice(0, 2).join(", ")})`);
  }
  if (imitated || credentialHits.length > 0) {
    const confidence = Math.min(0.99, (imitated ? 0.75 : 0.55) + credentialHits.length * 0.1);
    return { isSpam: confidence >= 0.6, category: "phishing", confidence, reasons };
  }

  // Le newsletter sono comunicazioni massive legittime: il linguaggio promozionale non basta.
  if (email.ai?.isNewsletter) {
    return { isSpam: false, category: null, confidence: 0.8, reasons: [] };
  }

  const spamHits = normalizeKeywords(SPAM_HINTS, settings.filters.spamKeywords).filter((h) =>
    text.includes(h)
  );
  if (spamHits.length >= 2) {
    const confidence = Math.min(0.97, 0.6 + spamHits.length * 0.1);
    return {
      isSpam: true,
      category: "spam",
      confidence,
      reasons: [`Linguaggio promozionale tipico dello spam (${spamHits.slice(0, 3).join(", ")})`],
    };
  }

  return { isSpam: false, category: null, confidence: 0.7, reasons: [] };
}

/**
 * Applica il verdetto all'email rispettando i limiti di autonomia:
 * - spostamento automatico attivo e confidenza sopra soglia → finisce in Spam;
 * - altrimenti resta in posta con un avviso "possibile spam".
 */
export function applySpamVerdict(
  email: Email,
  verdict: SpamVerdict,
  settings: Pick<Settings, "autonomy">
): Email {
  if (!verdict.isSpam || !verdict.category) return email;

  const reason = verdict.reasons.join(" · ");
  const autoMove =
    settings.autonomy.autoMoveSpam &&
    verdict.confidence >= settings.autonomy.minConfidenceForAutoAction;

  if (!autoMove) {
    return {
      ...email,
      ai: { ...email.ai, spamSuspected: true, flagReason: `Possibile ${verdict.category}: ${reason}` },
    };
  }

  return {
    ...email,
    status: "archiviata",
    ai: {
      ...email.ai,
      isSpam: true,
      spamSuspected: false,
      category: verdict.category,
      folderBeforeSpam: email.ai.folder,
      folder: SPAM_SECTION,
      priority: "bassa",
      priorityReason: verdict.category === "phishing" ? "Tentativo di phishing" : "Spam",
      flagReason: reason,
      suggestedReply: null,
      calendarEvent: null,
      confidence: verdict.confidence,
    },
  };
}
