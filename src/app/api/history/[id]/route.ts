import { NextRequest, NextResponse } from "next/server";
import { deleteNotesById, getNotesById } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const notes = await getNotesById(id);
  if (!notes) {
    return NextResponse.json({ error: "Notes not found" }, { status: 404 });
  }
  return NextResponse.json({ notes });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = await deleteNotesById(id);
  if (!deleted) {
    return NextResponse.json({ error: "Notes not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
