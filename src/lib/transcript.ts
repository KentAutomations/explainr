// SERVER ONLY: fetches a video's captions and title from YouTube.

import { YoutubeTranscript } from "youtube-transcript";
import { decodeEntities as decode, formatTime, watchUrl } from "./youtube";

/** An error whose message is safe and helpful to show the user. */
export class TranscriptError extends Error {}

type CaptionLine = { text: string; duration: number; offset: number };

async function fetchCaptionLines(videoId: string): Promise<CaptionLine[]> {
  // Prefer English captions; many videos have several languages.
  try {
    return await YoutubeTranscript.fetchTranscript(videoId, { lang: "en" });
  } catch {
    // No English track — fall back to whatever captions the video has.
  }
  try {
    return await YoutubeTranscript.fetchTranscript(videoId);
  } catch (err) {
    console.error("Transcript fetch failed:", err);
    throw new TranscriptError(
      "Couldn't get captions for this video. It may have captions turned off, or be private or age-restricted.",
    );
  }
}

/**
 * Returns the transcript as text, grouped into ~20-second blocks that each
 * start with a timestamp, e.g. "[1:20] and that's why the sky is blue".
 * Grouping keeps it shorter (cheaper for the AI) while keeping timestamps useful.
 */
export async function getTranscript(videoId: string): Promise<string> {
  const lines = await fetchCaptionLines(videoId);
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
