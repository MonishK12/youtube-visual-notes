import { execFile } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import ffmpegStatic from "ffmpeg-static";
import YTDlpWrap from "yt-dlp-wrap";
import { canonicalYouTubeUrl } from "./youtube";

const execFileAsync = promisify(execFile);

const CACHE_DIR = path.join(process.cwd(), ".cache");
const BIN_DIR = path.join(CACHE_DIR, "bin");
const FRAMES_DIR = path.join(CACHE_DIR, "frames");

const ytDlpBinaryName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
const ytDlpLocalPath = path.join(BIN_DIR, ytDlpBinaryName);

function resolveFfmpegPath(): string {
  if (typeof ffmpegStatic === "string" && ffmpegStatic.length > 0) {
    return ffmpegStatic;
  }
  return path.join(
    process.cwd(),
    "node_modules",
    "ffmpeg-static",
    process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"
  );
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function ensureYtDlpBinary(): Promise<string> {
  // 1. Check if cached local binary exists
  if (await fileExists(ytDlpLocalPath)) {
    return ytDlpLocalPath;
  }

  // 2. Check if system yt-dlp is installed on PATH
  try {
    await execFileAsync("yt-dlp", ["--version"], { timeout: 5000 });
    return "yt-dlp";
  } catch {
    // not on PATH, download to .cache/bin
  }

  await fs.mkdir(BIN_DIR, { recursive: true });
  await YTDlpWrap.downloadFromGithub(ytDlpLocalPath);
  return ytDlpLocalPath;
}

async function getVideoStreamUrl(videoId: string): Promise<string> {
  const ytDlpPath = await ensureYtDlpBinary();
  const ytDlp = new YTDlpWrap(ytDlpPath);
  const url = canonicalYouTubeUrl(videoId);

  const output = await ytDlp.execPromise([
    "-g",
    "-f",
    "best[height<=720][ext=mp4]/bestvideo[height<=720][ext=mp4]/best[height<=720]/best",
    "--no-playlist",
    "--no-warnings",
    url,
  ]);

  const firstLine = output
    .split(/\r?\n/)
    .map((s) => s.trim())
    .find((s) => s.startsWith("http"));

  if (!firstLine) {
    throw new Error("Could not resolve direct video stream URL from yt-dlp");
  }
  return firstLine;
}

async function extractSingleFrame(
  ffmpegPath: string,
  streamUrl: string,
  seconds: number,
  outFile: string
): Promise<boolean> {
  if (await fileExists(outFile)) {
    return true;
  }

  try {
    await execFileAsync(
      ffmpegPath,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-ss",
        String(Math.max(0, Math.floor(seconds))),
        "-i",
        streamUrl,
        "-frames:v",
        "1",
        "-q:v",
        "2",
        "-vf",
        "scale='min(1280,iw)':-2",
        "-y",
        outFile,
      ],
      { timeout: 25000 }
    );
    return await fileExists(outFile);
  } catch {
    return false;
  }
}

export interface FrameExtractionResult {
  method: "ffmpeg-keyframe" | "thumbnail-fallback";
  framesBySecond: Record<number, string>;
  extractedCount: number;
  message?: string;
}

export async function extractVideoFrames(
  videoId: string,
  timestampsSeconds: number[]
): Promise<FrameExtractionResult> {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    throw new Error("Invalid YouTube video ID");
  }

  const uniqueSeconds = Array.from(
    new Set(timestampsSeconds.map((s) => Math.max(0, Math.floor(s))))
  ).slice(0, 16);

  const framesBySecond: Record<number, string> = {};
  if (uniqueSeconds.length === 0) {
    return {
      method: "ffmpeg-keyframe",
      framesBySecond,
      extractedCount: 0,
    };
  }

  const videoFramesDir = path.join(FRAMES_DIR, videoId);
  await fs.mkdir(videoFramesDir, { recursive: true });

  // Check if all frames are already cached
  const missing: number[] = [];
  for (const sec of uniqueSeconds) {
    const filename = `frame_${sec}.jpg`;
    const filePath = path.join(videoFramesDir, filename);
    if (await fileExists(filePath)) {
      framesBySecond[sec] = `/api/frames/${videoId}/${filename}`;
    } else {
      missing.push(sec);
    }
  }

  if (missing.length === 0) {
    return {
      method: "ffmpeg-keyframe",
      framesBySecond,
      extractedCount: Object.keys(framesBySecond).length,
    };
  }

  try {
    const ffmpegPath = resolveFfmpegPath();
    if (!(await fileExists(ffmpegPath))) {
      throw new Error(`ffmpeg binary not found at ${ffmpegPath}`);
    }

    const streamUrl = await getVideoStreamUrl(videoId);

    // Extract in small batches of 3 for speed without saturating sockets
    const batchSize = 3;
    for (let i = 0; i < missing.length; i += batchSize) {
      const batch = missing.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (sec) => {
          const filename = `frame_${sec}.jpg`;
          const outFile = path.join(videoFramesDir, filename);
          const ok = await extractSingleFrame(ffmpegPath, streamUrl, sec, outFile);
          if (ok) {
            framesBySecond[sec] = `/api/frames/${videoId}/${filename}`;
          }
        })
      );
    }

    const extractedCount = Object.keys(framesBySecond).length;
    if (extractedCount > 0) {
      return {
        method: "ffmpeg-keyframe",
        framesBySecond,
        extractedCount,
      };
    }

    throw new Error("No keyframes could be extracted from stream");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    // Fallback to YouTube storyboard/preview frames (1, 2, 3, hqdefault)
    const fallbackPool = [
      `https://i.ytimg.com/vi/${videoId}/hq1.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hq2.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hq3.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    ];
    uniqueSeconds.forEach((sec, idx) => {
      framesBySecond[sec] = fallbackPool[idx % fallbackPool.length];
    });

    return {
      method: "thumbnail-fallback",
      framesBySecond,
      extractedCount: 0,
      message: `Exact keyframe extraction unavailable (${reason}); showing YouTube preview frames instead.`,
    };
  }
}

export async function readCachedFrame(
  videoId: string,
  filename: string
): Promise<Buffer | null> {
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
  if (!/^frame_\d+\.jpg$/.test(filename)) return null;

  const target = path.join(FRAMES_DIR, videoId, filename);
  try {
    return await fs.readFile(target);
  } catch {
    return null;
  }
}
