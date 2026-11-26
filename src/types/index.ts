export type ContactType = "interno" | "cliente" | "fornitore";
export type ContactTier = "vip" | "standard";

export interface Contact {
  id: string;
  name: string;
  email: string;
  type: ContactType;
  role?: string;
  company?: string;
  tier?: ContactTier;
}

export interface EmailAttachment {
  name: string;
  type: string;
  sizeKb: number;
}

export interface EmailDeadline {
  date: string;
  description: string;
}

export interface CalendarEventDraft {
  title: string;
  start: string;
  durationMinutes: number;
}

export type EmailCategory =
  | "cliente"
  | "fornitore"
  | "interno"
  | "newsletter"
  | "spam"
  | "phishing";

export type EmailPriority = "alta" | "media" | "bassa";

export type EmailStatus =
  | "da_gestire"
  | "gestita"
  | "archiviata"
  | "posticipata"
  | "eliminata";

export interface PriorityFactor {
  factor: string;
  points: number;
}

/** Task estratto dall'AI ma non creato (autonomia disattivata o confidenza bassa). */
export interface SuggestedTask {
  title: string;
  ownerId: string;
  dueDate: string;
  priority: EmailPriority;
}

export type SenderClass =
  | "vip"
  | "nuovo_contatto"
  | "standard"
  | "fornitore"
  | "interno"
  | "sconosciuto";

export interface EmailAI {
  category: EmailCategory;
  folder: string;
  isSpam: boolean;
  /** Possibile spam non spostato (autonomia disattivata o confidenza sotto soglia). */
  spamSuspected?: boolean;
  /** Raggruppamento in cui ripristinare l'email se si segnala "Non è spam". */
  folderBeforeSpam?: string;
  isNewsletter: boolean;
  priority: EmailPriority;
  priorityReason: string;
  priorityScore?: number;
  priorityFactors?: PriorityFactor[];
  flagReason: string | null;
  summary: string;
  deadlines: EmailDeadline[];
  taskIds: string[];
  suggestedReply: string | null;
  calendarEvent: CalendarEventDraft | null;
  attachmentSummary: string | null;
  confidence: number;
  suggestedTasks?: SuggestedTask[];
  analysisSource?: "llm" | "rules";
  analysisProvider?: string;
  analyzedAt?: string;
}

export interface Email {
  id: string;
  fromId: string | null;
  from: string;
  to: string[];
  date: string;
  subject: string;
  body: string;
  attachments: EmailAttachment[];
  ai: EmailAI;
  status: EmailStatus;
  lastReminderAt?: string;
  reminderCount?: number;
  /** Valorizzati quando l'email è nel cestino. */
  deletedAt?: string;
  statusBeforeDelete?: EmailStatus;
}

export interface Task {
  id: string;
  emailId: string;
  title: string;
  ownerId: string;
  dueDate: string;
  priority: EmailPriority;
  done: boolean;
  lastReminderAt?: string;
  reminderCount?: number;
}

export interface AutonomySettings {
  autoArchiveNewsletter: boolean;
  autoMoveSpam: boolean;
  autoCreateTasks: boolean;
  autoSendReply: boolean;
  autoAddCalendar: boolean;
  /** Invia da solo i solleciti per task/scadenze superate (max 1 ogni 24h per elemento). */
  autoSendReminders?: boolean;
  minConfidenceForAutoAction: number;
}

export interface GoogleCalendarIntegration {
  connected: boolean;
  accountEmail: string | null;
  lastSyncedAt: string | null;
}

export interface Settings {
  mailboxOwnerId: string;
  demoToday: string;
  folders: string[];
  autonomy: AutonomySettings;
  priority: {
    vipTiers: string[];
    urgentKeywords: string[];
    senderPoints?: Record<SenderClass, number>;
    deadlinePoints?: { scaduta_o_oggi: number; entro_2_giorni: number; entro_7_giorni: number };
    urgentKeywordPoints?: number;
    actionRequestedPoints?: number;
    aiMaxPoints?: number;
    thresholds?: { alta: number; media: number };
  };
  filters: {
    trustedDomains: string[];
    blockedDomains: string[];
    /** Parole chiave aggiuntive per il filtro spam/phishing (oltre a quelle predefinite). */
    spamKeywords?: string[];
    phishingKeywords?: string[];
  };
  privacy: {
    maskPersonalData: boolean;
    dataRegion: string;
    retentionDays: number;
    sendAttachmentsToAI: boolean;
  };
  googleCalendar?: GoogleCalendarIntegration;
  /** Modello AI scelto in Impostazioni; null/assente = predefiniti da .env.local. */
  ai?: { provider: "gemini" | "groq"; model: string } | null;
  followUps?: {
    /** Ore massime di attesa di una risposta per priorità. */
    replyHours?: Partial<Record<EmailPriority, number>>;
  };
}

export interface CalendarEvent {
  id: string;
  emailId?: string;
  title: string;
  start: string;
  durationMinutes: number;
  participants: string[];
  status: "confirmed" | "draft" | "discarded";
  location?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "info" | "warning" | "error";
}

export interface ActiveScreenContext {
  route: string;
  screenName: string;
  selectedEmailId?: string | null;
  selectedDate?: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  citedEmailIds?: string[];
  citedTaskIds?: string[];
}

export type ReplyTone = "formale" | "cordiale";
