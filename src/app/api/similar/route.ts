// POST /api/similar
// Finds YouTube videos similar to one that's been explained.

import { NextResponse } from "next/server";
import { requireAccess } from "@/lib/access";
import { ClaudeError, hasApiKey } from "@/lib/claude";
import { findSimilarVideos } from "@/lib/similar";
import { isRecord } from "@/lib/validate";
import { extractVideoId } from "@/lib/youtube";
import { hasYouTubeKey, YouTubeSearchError } from "@/lib/youtubeSearch";

export const maxDuration = 60;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const denied = await requireAccess(req);
  if (denied) return denied;

  if (!hasApiKey()) {
    return fail("No Anthropic API key set. Add ANTHROPIC_API_KEY to .env.local and restart the server.", 500);
  }
  if (!hasYouTubeKey()) {
    return fail("No YouTube API key set. Add YOUTUBE_API_KEY to .env.local and restart the server.", 500);
  }

  const body: unknown = await req.json().catch(() => null);
  if (!isRecord(body)) return fail("Invalid request.");

  const videoId = typeof body.videoId === "string" ? extractVideoId(body.videoId) : null;
  if (!videoId) return fail("Unknown video.");

  const explanation = typeof body.explanation === "string" ? body.explanation.trim() : "";
  if (!explanation) return fail("Explain the video first, then look for similar ones.");

  const title = typeof body.title === "string" ? body.title.slice(0, 300) : "Untitled video";
  const language =
    typeof body.language === "string" && body.language.trim() ? body.language.trim().slice(0, 40) : "English";

  try {
    const result = await findSimilarVideos({ videoId, title, explanation, language });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof YouTubeSearchError || err instanceof ClaudeError) return fail(err.message, 502);
    console.error("Find similar failed:", err);
    return fail("Couldn't find similar videos. Please try again.", 500);
  }
}
