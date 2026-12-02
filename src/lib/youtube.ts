// Helpers for working with YouTube links and timestamps.
// Safe to use in both the browser and the server.

const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Pulls the 11-character video ID out of any common YouTube link:
 * youtube.com/watch?v=…, youtu.be/…, /shorts/…, /embed/…, /live/…, or a bare ID.
 */
export function extractVideoId(input: string): string | null {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;

  let url: URL;
  try {
    url = new URL(text.startsWith("http") ? text : `https://${text}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m)\./, "");
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = url.pathname.slice(1).split("/")[0];
  } else if (host.endsWith("youtube.com") || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      candidate = url.searchParams.get("v");
    } else {
      const match = url.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);
      if (match) candidate = match[2];
    }
  }

  return candidate && VIDEO_ID.test(candidate) ? candidate : null;
}

/** 75 -> "1:15", 3725 -> "1:02:05" */
export function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = String(s % 60).padStart(2, "0");
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** "1:15" -> 75, "1:02:05" -> 3725 */
export function parseTime(stamp: string): number | null {
  const parts = stamp.split(":").map(Number);
  if (parts.some(Number.isNaN)) return null;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

/** YouTube text often contains HTML codes like &amp;#39; — turn them back into normal text. */
export function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export const thumbnailUrl = (videoId: string) =>
  `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

export const watchUrl = (videoId: string) =>
  `https://www.youtube.com/watch?v=${videoId}`;
