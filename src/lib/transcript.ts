// SERVER ONLY: fetches a video's captions and title.
//
// Where the captions come from:
//   1. Straight from YouTube (free). Works from home internet connections, but
//      YouTube usually blocks cloud servers like Vercel's.
//   2. Supadata, a transcript service (free plan: 100 a month), used when
//      direct fetching fails and SUPADATA_API_KEY is set.
// Transcripts are cached in memory so follow-up questions about the same video
// don't fetch (and pay for) it again.

import { YoutubeTranscript } from "youtube-transcript";
import { decodeEntities as decode, formatTime, watchUrl } from "./youtube";

/** An error whose message is safe and helpful to show the user. */
export class TranscriptError extends Error {}

type CaptionLine = { text: string; duration: number; offset: number };

const NO_CAPTIONS =
  "Couldn't get captions for this video. It may have captions turned off, or be private or age-restricted.";

/** 1. Free: ask YouTube directly. */
async function fetchFromYouTube(videoId: string): Promise<CaptionLine[]> {
  // Prefer English captions; many videos have several languages.
  try {
    return await YoutubeTranscript.fetchTranscript(videoId, { lang: "en" });
  } catch {
    // No English track — fall back to whatever captions the video has.
  }
  return await YoutubeTranscript.fetchTranscript(videoId);
}

const SUPADATA_URL = "https://api.supadata.ai/v1/transcript";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface SupadataResult {
  content?: { text: string; offset: number; duration: number }[] | string;
  jobId?: string;
  status?: "queued" | "active" | "completed" | "failed";
  error?: string | null;
}

/** 2. Fallback: the Supadata transcript service (times are in milliseconds). */
export async function fetchFromSupadata(videoId: string): Promise<CaptionLine[]> {
  const headers = { "x-api-key": process.env.SUPADATA_API_KEY ?? "" };
  // mode=native: only use the video's real captions. AI-generated transcripts
  // cost 2 credits per minute and would use up the free plan quickly.
  const params = new URLSearchParams({ url: watchUrl(videoId), lang: "en", mode: "native" });
  let res = await fetch(`${SUPADATA_URL}?${params}`, { headers });

  if (res.status === 206) throw new TranscriptError(NO_CAPTIONS);
  let data = (await res.json().catch(() => ({}))) as SupadataResult;

  // Long videos are processed in the background: poll until the job finishes.
  for (let attempt = 0; data.jobId && attempt < 20; attempt++) {
    await sleep(1500);
    res = await fetch(`${SUPADATA_URL}/${data.jobId}`, { headers });
    const job = (await res.json().catch(() => ({}))) as SupadataResult;
    if (job.status === "completed") data = job;
    else if (job.status === "failed" || !res.ok) throw new TranscriptError(NO_CAPTIONS);
  }

  if (!res.ok) {
    console.error("Supadata error:", res.status, data.error);
    if (res.status === 429 || res.status === 402) {
      throw new TranscriptError("This site has used up its free transcripts for now. Try again later.");
    }
    if (res.status === 401 || res.status === 403) {
      throw new TranscriptError("The transcript service isn't set up correctly (check SUPADATA_API_KEY).");
    }
    throw new TranscriptError(NO_CAPTIONS);
  }
  if (!Array.isArray(data.content)) throw new TranscriptError(NO_CAPTIONS);
  return data.content;
}

async function fetchCaptionLines(videoId: string): Promise<CaptionLine[]> {
  try {
    return await fetchFromYouTube(videoId);
  } catch (err) {
    if (!process.env.SUPADATA_API_KEY) {
      console.error("Transcript fetch failed:", err);
      throw new TranscriptError(NO_CAPTIONS);
    }
    console.warn("Direct transcript fetch failed, using Supadata:", (err as Error)?.message);
    return await fetchFromSupadata(videoId);
  }
}

// Small in-memory cache: the newest 50 transcripts, kept for an hour.
const cache = new Map<string, { transcript: string; at: number }>();
const CACHE_MS = 60 * 60 * 1000;

/**
 * Returns the transcript as text, grouped into ~20-second blocks that each
 * start with a timestamp, e.g. "[1:20] and that's why the sky is blue".
 * Grouping keeps it shorter (cheaper for the AI) while keeping timestamps useful.
 */
export async function getTranscript(videoId: string): Promise<string> {
  const hit = cache.get(videoId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.transcript;

  const transcript = formatTranscript(await fetchCaptionLines(videoId));
  cache.delete(videoId);
  cache.set(videoId, { transcript, at: Date.now() });
  if (cache.size > 50) cache.delete(cache.keys().next().value!);
  return transcript;
}

export function formatTranscript(lines: CaptionLine[]): string {
  if (!lines.length) throw new TranscriptError("This video has no captions to read.");

  // Depending on the caption format, times arrive in seconds or milliseconds.
  // Caption lines last a few seconds, so a typical duration over 50 means ms.
  const durations = lines.map((l) => l.duration).sort((a, b) => a - b);
  const inMilliseconds = durations[Math.floor(durations.length / 2)] > 50;
  const toSeconds = (n: number) => (inMilliseconds ? n / 1000 : n);

  const blocks: string[] = [];
  let blockStart = -Infinity;
  let stamp = "";
  let words: string[] = [];

  for (const line of lines) {
    const t = toSeconds(line.offset);
    if (t - blockStart >= 20) {
      if (words.length) blocks.push(`[${stamp}] ${words.join(" ")}`);
      blockStart = t;
      stamp = formatTime(t);
      words = [];
    }
    const text = decode(line.text);
    if (text) words.push(text);
  }
  if (words.length) blocks.push(`[${stamp}] ${words.join(" ")}`);

  return blocks.join("\n");
}

/** Gets the video's title using YouTube's public oEmbed endpoint (no key needed). */
export async function getVideoTitle(videoId: string): Promise<string> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl(videoId))}`,
    );
    if (res.ok) {
      const data = (await res.json()) as { title?: string };
      if (data.title) return data.title;
    }
  } catch {
    // Title is nice-to-have; carry on without it.
  }
  return "Untitled video";
}
