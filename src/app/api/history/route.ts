import { NextResponse } from "next/server";
import { listNotes } from "@/lib/storage";

export async function GET() {
  const notes = await listNotes();
  const summaries = notes.map((n) => ({
    id: n.id,
    createdAt: n.createdAt,
    depth: n.depth,
    modelUsed: n.modelUsed,
    video: n.video,
    sectionCount: n.sections.length,
  }));
  return NextResponse.json({ items: summaries });
}
