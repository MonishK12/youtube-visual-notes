import { NextRequest, NextResponse } from "next/server";
import { readCachedFrame } from "@/lib/frames";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ videoId: string; filename: string }> }
) {
  const { videoId, filename } = await context.params;
  const buffer = await readCachedFrame(videoId, filename);
  if (!buffer) {
    return NextResponse.json({ error: "Frame not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
