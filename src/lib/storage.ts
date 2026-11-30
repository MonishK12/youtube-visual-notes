import { promises as fs } from "fs";
import path from "path";
import type { GeneratedNotes } from "./types";

const NOTES_DIR = path.join(process.cwd(), ".data", "notes");

function assertSafeId(id: string): string {
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(id)) {
    throw new Error("Invalid note id");
  }
  return id;
}

async function ensureNotesDir() {
  await fs.mkdir(NOTES_DIR, { recursive: true });
}

export async function saveNotes(notes: GeneratedNotes): Promise<void> {
  await ensureNotesDir();
  const safeId = assertSafeId(notes.id);
  const filePath = path.join(NOTES_DIR, `${safeId}.json`);
  await fs.writeFile(filePath, JSON.stringify(notes, null, 2), "utf8");
}

export async function getNotesById(id: string): Promise<GeneratedNotes | null> {
  try {
    const safeId = assertSafeId(id);
    const filePath = path.join(NOTES_DIR, `${safeId}.json`);
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as GeneratedNotes;
  } catch {
    return null;
  }
}

export async function listNotes(): Promise<GeneratedNotes[]> {
  try {
    await ensureNotesDir();
    const entries = await fs.readdir(NOTES_DIR);
    const items: GeneratedNotes[] = [];
    for (const file of entries) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await fs.readFile(path.join(NOTES_DIR, file), "utf8");
        items.push(JSON.parse(raw) as GeneratedNotes);
      } catch {
        // skip corrupted file
      }
    }
    return items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return [];
  }
}

export async function deleteNotesById(id: string): Promise<boolean> {
  try {
    const safeId = assertSafeId(id);
    await fs.unlink(path.join(NOTES_DIR, `${safeId}.json`));
    return true;
  } catch {
    return false;
  }
}
