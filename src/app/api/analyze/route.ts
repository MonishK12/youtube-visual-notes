import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractVideoFrames } from "@/lib/frames";
import { generateNotesFromYouTube } from "@/lib/gemini";
import { saveNotes } from "@/lib/storage";
import { extractYouTubeVideoId, fetchYouTubeOEmbed } from "@/lib/youtube";

export const maxDuration = 300;

const analyzeSchema = z.object({
  url: z.string().min(1, "YouTube URL is required"),
  depth: z.enum(["comprehensive", "technical", "executive"]).default("comprehensive"),
  customFocus: z.string().max(500).optional(),
  apiKey: z.string().optional(),
  model: z.string().optional(),
  extractFrames: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload" },
        { status: 400 }
      );
    }

    const { url, depth, customFocus, apiKey, model, extractFrames } = parsed.data;
    const videoId = extractYouTubeVideoId(url);
    if (!videoId) {
      return NextResponse.json(
        { error: "Could not parse a valid YouTube video URL or 11-character video ID." },
        { status: 400 }
      );
    }

    const meta = await fetchYouTubeOEmbed(videoId);

    const notes = await generateNotesFromYouTube({
      videoId,
      title: meta.title,
      channelName: meta.authorName,
      thumbnailUrl: meta.thumbnailUrl,
      depth,
      customFocus,
      apiKey,
      model,
    });

    if (extractFrames) {
      const timestamps = notes.sections
        .map((s) => s.visualMoment?.timestampSeconds)
        .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

      const frameResult = await extractVideoFrames(videoId, timestamps);

      notes.sections = notes.sections.map((section) => {
        if (!section.visualMoment) return section;
        const sec = Math.max(0, Math.floor(section.visualMoment.timestampSeconds));
        const resolvedUrl = frameResult.framesBySecond[sec];
        return {
          ...section,
          visualMoment: {
            ...section.visualMoment,
            imageUrl:
              frameResult.method === "ffmpeg-keyframe" ? resolvedUrl : undefined,
            fallbackImageUrl:
              frameResult.method === "thumbnail-fallback"
                ? resolvedUrl
                : meta.thumbnailUrl,
          },
        };
      });

      notes.frameExtractionStatus = {
        method: frameResult.method,
        extractedCount: frameResult.extractedCount,
        message: frameResult.message,
      };
    } else {
      notes.frameExtractionStatus = {
        method: "none",
        extractedCount: 0,
      };
    }

    await saveNotes(notes);
    return NextResponse.json({ notes });
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : "Failed to analyze YouTube video";
    let message = rawMessage;
    let status = 500;

    if (rawMessage.toLowerCase().includes("api key") || rawMessage.toLowerCase().includes("authentication")) {
      status = 400;
    } else if (
      rawMessage.includes("503") ||
      rawMessage.includes("UNAVAILABLE") ||
      rawMessage.includes("high demand") ||
      rawMessage.includes("All models unavailable")
    ) {
      status = 503;
      message =
        "All Gemini models are currently overloaded (503). This is a temporary Google API issue — please wait 30–60 seconds and try again.";
    }

    return NextResponse.json({ error: message }, { status });
  }
}
