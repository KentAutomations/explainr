// SERVER ONLY: searches YouTube using the official YouTube Data API v3.
// Needs YOUTUBE_API_KEY in .env.local.
//
// Quota: the free daily allowance is 10,000 units and each search costs 100,
// so "Find similar videos" (3 searches) can run about 33 times a day.

import { decodeEntities } from "./youtube";

export interface SearchResult {
  videoId: string;
  title: string;
  channel: string;
  description: string;
}

/** An error whose message is safe and helpful to show the user. */
export class YouTubeSearchError extends Error {}

export const hasYouTubeKey = () => Boolean(process.env.YOUTUBE_API_KEY);

interface ApiResponse {
  items?: {
    id?: { videoId?: string };
    snippet?: { title?: string; channelTitle?: string; description?: string };
  }[];
  error?: { code?: number; message?: string; errors?: { reason?: string }[] };
}

function friendlyError(data: ApiResponse): string {
  const reason = data.error?.errors?.[0]?.reason ?? "";
  if (reason === "quotaExceeded" || reason === "dailyLimitExceeded") {
    return "The daily YouTube search limit has been reached. Try again tomorrow.";
  }
  if (reason === "keyInvalid" || data.error?.message?.includes("API key not valid")) {
    return "The YouTube API key is wrong. Check YOUTUBE_API_KEY in .env.local.";
  }
  if (reason === "accessNotConfigured" || reason === "SERVICE_DISABLED") {
    return "The YouTube Data API isn't switched on for this key. Enable \"YouTube Data API v3\" in Google Cloud.";
  }
  return "YouTube search failed. Please try again.";
}

export async function searchYouTube(query: string, maxResults = 8): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    safeSearch: "moderate",
    maxResults: String(maxResults),
    q: query,
    key: process.env.YOUTUBE_API_KEY ?? "",
  });

  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
  const data = (await res.json().catch(() => ({}))) as ApiResponse;

  if (!res.ok) {
    console.error("YouTube search error:", res.status, data.error?.message);
    throw new YouTubeSearchError(friendlyError(data));
  }

  return (data.items ?? []).flatMap((item) => {
    const videoId = item.id?.videoId;
    if (!videoId) return [];
    return [
      {
        videoId,
        title: decodeEntities(item.snippet?.title ?? ""),
        channel: decodeEntities(item.snippet?.channelTitle ?? ""),
        description: decodeEntities(item.snippet?.description ?? ""),
      },
    ];
  });
}
