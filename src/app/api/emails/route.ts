import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeAndPersist } from "@/lib/analysis-runner";
import { purgeExpiredTrash, readJsonFile, writeJsonFile } from "@/lib/db";
import {
  SPAM_SECTION,
  applySpamVerdict,
  detectSpam,
  isInTrash,
  userFolders,
} from "@/lib/mailbox";
import type { Contact, Email, Settings, Task } from "@/types";

const patchEmailSchema = z.object({
  id: z.string(),
  status: z.enum(["da_gestire", "gestita", "archiviata", "posticipata"]).optional(),
  folder: z.string().min(1).optional(),
  isSpam: z.boolean().optional(),
  suggestedReply: z.string().nullable().optional(),
});

const renameFolderSchema = z.object({
  action: z.literal("rename_folder"),
  oldFolder: z.string().min(1),
  newFolder: z.string().min(1),
});

const idsSchema = z.array(z.string().min(1)).min(1).max(500);

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("trash"), ids: idsSchema }),
  z.object({ action: z.literal("restore"), ids: idsSchema }),
  z.object({ action: z.literal("mark_spam"), id: z.string().min(1) }),
  z.object({ action: z.literal("mark_not_spam"), id: z.string().min(1) }),
  z.object({ action: z.literal("scan_spam") }),
  z.object({ action: z.literal("accept_suggested_tasks"), id: z.string().min(1) }),
]);

async function loadContext(): Promise<{ settings: Settings; contacts: Contact[] }> {
  const [settings, contacts] = await Promise.all([
    readJsonFile<Settings>("settings.json"),
    readJsonFile<Contact[]>("contacts.json"),
  ]);
  return { settings, contacts };
}

function restoreFolder(email: Email, settings: Settings): string {
  const folders = userFolders(settings.folders);
  const previous = email.ai.folderBeforeSpam;
  if (previous && folders.includes(previous)) return previous;
  return folders.includes("Nuovi contatti") ? "Nuovi contatti" : folders[0] ?? "Nuovi contatti";
}

export async function GET() {
  const emails = await purgeExpiredTrash();
  return NextResponse.json({ emails, total: emails.length });
}

/** Ricezione di una nuova email: passa dal filtro spam prima di essere salvata. */
export async function POST(req: NextRequest) {
  try {
    const email = (await req.json()) as Email;
    if (!email?.id || !email?.subject || !email?.from || !email?.ai) {
      return NextResponse.json({ error: "Email non valida" }, { status: 400 });
    }

    const { settings, contacts } = await loadContext();
    const verdict = detectSpam(email, settings, contacts);
    const classified = applySpamVerdict(email, verdict, settings);

    const emails = await readJsonFile<Email[]>("emails.json");
    const updated = [classified, ...emails.filter((e) => e.id !== classified.id)];
    await writeJsonFile("emails.json", updated);

    // Le email non spam passano dall'analisi AI (priorità, task, scadenze, bozze).
    if (!classified.ai.isSpam) {
      const analysis = await analyzeAndPersist(classified);
      return NextResponse.json(
        {
          email: analysis.email,
          tasks: analysis.tasks,
          calendarEvents: analysis.calendarEvents,
          analysis: { source: analysis.source, provider: analysis.provider },
          spam: verdict,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ email: classified, tasks: [], calendarEvents: [], spam: verdict }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Errore salvataggio email" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const raw = await req.json();

    const action = actionSchema.safeParse(raw);
    if (action.success) {
      return handleAction(action.data);
    }

    const renameParsed = renameFolderSchema.safeParse(raw);
    if (renameParsed.success) {
      const emails = await readJsonFile<Email[]>("emails.json");
      const updated = emails.map((e) =>
        e.ai.folder === renameParsed.data.oldFolder
          ? { ...e, ai: { ...e.ai, folder: renameParsed.data.newFolder } }
          : e
      );
      await writeJsonFile("emails.json", updated);
      return NextResponse.json({ updated: true });
    }

    const parsed = patchEmailSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload non valido", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const emails = await readJsonFile<Email[]>("emails.json");
    const target = emails.find((e) => e.id === parsed.data.id);
    if (!target) {
      return NextResponse.json({ error: "Email non trovata" }, { status: 404 });
    }

    const updatedEmail: Email = {
      ...target,
      status: parsed.data.status ?? target.status,
      ai: {
        ...target.ai,
        folder: parsed.data.folder ?? target.ai.folder,
        isSpam: parsed.data.isSpam ?? target.ai.isSpam,
        suggestedReply:
          parsed.data.suggestedReply !== undefined
            ? parsed.data.suggestedReply
            : target.ai.suggestedReply,
      },
    };

    const next = emails.map((e) => (e.id === updatedEmail.id ? updatedEmail : e));
    await writeJsonFile("emails.json", next);
    return NextResponse.json({ email: updatedEmail });
  } catch {
    return NextResponse.json({ error: "Errore aggiornamento email" }, { status: 500 });
  }
}

async function acceptSuggestedTasks(id: string) {
  const [emails, tasks] = await Promise.all([
    readJsonFile<Email[]>("emails.json"),
    readJsonFile<Task[]>("tasks.json"),
  ]);
  const email = emails.find((e) => e.id === id);
  const suggested = email?.ai.suggestedTasks ?? [];
  if (!email || suggested.length === 0) {
    return NextResponse.json({ emails: [], tasks: [], count: 0 });
  }
  const stamp = Date.now();
  const created: Task[] = suggested.map((t, i) => ({
    id: `t-ai-${id}-${stamp}-${i}`,
    emailId: id,
    done: false,
    ...t,
  }));
  const updatedEmail: Email = {
    ...email,
    ai: {
      ...email.ai,
      taskIds: [...email.ai.taskIds, ...created.map((t) => t.id)],
      suggestedTasks: [],
    },
  };
  await Promise.all([
    writeJsonFile("emails.json", emails.map((e) => (e.id === id ? updatedEmail : e))),
    writeJsonFile("tasks.json", [...tasks, ...created]),
  ]);
  return NextResponse.json({ emails: [updatedEmail], tasks: created, count: created.length });
}

async function handleAction(input: z.infer<typeof actionSchema>) {
  if (input.action === "accept_suggested_tasks") return acceptSuggestedTasks(input.id);
  const emails = await readJsonFile<Email[]>("emails.json");
  const now = new Date().toISOString();
  const changed: Email[] = [];

  const update = (pred: (e: Email) => boolean, fn: (e: Email) => Email) =>
    emails.map((e) => {
      if (!pred(e)) return e;
      const next = fn(e);
      if (next !== e) changed.push(next);
      return next;
    });

  let next: Email[];
  switch (input.action) {
    case "trash": {
      const ids = new Set(input.ids);
      next = update(
        (e) => ids.has(e.id) && !isInTrash(e),
        (e) => ({ ...e, status: "eliminata", statusBeforeDelete: e.status, deletedAt: now })
      );
      break;
    }
    case "restore": {
      const ids = new Set(input.ids);
      next = update(
        (e) => ids.has(e.id) && isInTrash(e),
        (e) => {
          const { deletedAt: _d, statusBeforeDelete, ...rest } = e;
          return { ...rest, status: statusBeforeDelete ?? "da_gestire" };
        }
      );
      break;
    }
    case "mark_spam": {
      next = update(
        (e) => e.id === input.id && !e.ai.isSpam,
        (e) => ({
          ...e,
          status: "archiviata",
          ai: {
            ...e.ai,
            isSpam: true,
            spamSuspected: false,
            category: e.ai.category === "phishing" ? "phishing" : "spam",
            folderBeforeSpam: e.ai.folder,
            folder: SPAM_SECTION,
            priority: "bassa",
            flagReason: e.ai.spamSuspected && e.ai.flagReason
              ? e.ai.flagReason.replace(/^Possibile \w+: /, "")
              : "Segnalata manualmente come spam",
            suggestedReply: null,
          },
        })
      );
      break;
    }
    case "mark_not_spam": {
      const settings = await readJsonFile<Settings>("settings.json");
      next = update(
        (e) => e.id === input.id && (e.ai.isSpam || Boolean(e.ai.spamSuspected)),
        (e) => ({
          ...e,
          status: e.ai.isSpam ? "da_gestire" : e.status,
          ai: {
            ...e.ai,
            isSpam: false,
            spamSuspected: false,
            category: e.ai.category === "spam" || e.ai.category === "phishing" ? "cliente" : e.ai.category,
            folder: e.ai.isSpam ? restoreFolder(e, settings) : e.ai.folder,
            flagReason: null,
          },
        })
      );
      break;
    }
    case "scan_spam": {
      const { settings, contacts } = await loadContext();
      next = update(
        (e) => !isInTrash(e) && !e.ai.isSpam && !e.ai.spamSuspected,
        (e) => {
          const verdict = detectSpam(e, settings, contacts);
          return verdict.isSpam ? applySpamVerdict(e, verdict, settings) : e;
        }
      );
      break;
    }
  }

  if (changed.length > 0) await writeJsonFile("emails.json", next);
  return NextResponse.json({ emails: changed, count: changed.length });
}

/**
 * Eliminazione definitiva: solo email già nel cestino.
 * DELETE /api/emails?id=<id>  oppure  DELETE /api/emails?scope=trash (svuota cestino)
 */
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    const scope = req.nextUrl.searchParams.get("scope");
    if (!id && scope !== "trash") {
      return NextResponse.json({ error: "Specificare id oppure scope=trash" }, { status: 400 });
    }

    const emails = await readJsonFile<Email[]>("emails.json");
    const toDelete = emails.filter((e) => isInTrash(e) && (scope === "trash" || e.id === id));
    if (id && toDelete.length === 0) {
      return NextResponse.json({ error: "Email non presente nel cestino" }, { status: 404 });
    }

    const removed = new Set(toDelete.map((e) => e.id));
    await writeJsonFile("emails.json", emails.filter((e) => !removed.has(e.id)));
    return NextResponse.json({ deleted: [...removed] });
  } catch {
    return NextResponse.json({ error: "Errore eliminazione email" }, { status: 500 });
  }
}
