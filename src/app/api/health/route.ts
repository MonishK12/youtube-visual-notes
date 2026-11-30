import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL } from "@/lib/gemini";

export async function GET() {
  const hasServerKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim() ||
      process.env.GOOGLE_GENAI_USE_ENTERPRISE === "true"
  );

  return NextResponse.json({
    hasServerKey,
    defaultModel: DEFAULT_GEMINI_MODEL,
  });
}
