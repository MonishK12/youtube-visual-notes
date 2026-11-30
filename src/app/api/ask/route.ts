import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { askFollowUpAboutVideo } from "@/lib/gemini";

const askSchema = z.object({
  videoUrl: z.string().url(),
  notesContext: z.unknown(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .default([]),
  question: z.string().min(1).max(2000),
  apiKey: z.string().optional(),
  model: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = askSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const answer = await askFollowUpAboutVideo(parsed.data);
    return NextResponse.json({ answer });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to answer question";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
