// POST /api/explain
// Takes a YouTube link + options, fetches the transcript, and streams back
// the AI's explanation.

import { NextResponse } from "next/server";
import { requireAccess } from "@/lib/access";
import { hasApiKey, streamClaude } from "@/lib/claude";
import { buildExplainRequest, buildSystemPrompt } from "@/lib/prompts";
import { getTranscript, getVideoTitle, TranscriptError } from "@/lib/transcript";
import { isRecord, parseOptions } from "@/lib/validate";
import { extractVideoId } from "@/lib/youtube";

export const maxDuration = 60;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const denied = await requireAccess(req);
  if (denied) return denied;

  if (!hasApiKey()) {
    return fail("No API key set. Add ANTHROPIC_API_KEY to .env.local and restart the server.", 500);
  }

  const body: unknown = await req.json().catch(() => null);
  if (!isRecord(body)) return fail("Invalid request.");

  const videoId = typeof body.url === "string" ? extractVideoId(body.url) : null;
  if (!videoId) return fail("That doesn't look like a YouTube link.");

  const options = parseOptions(body);
  if (typeof options === "string") return fail(options);

  let transcript: string;
  let title: string;
  try {
    [transcript, title] = await Promise.all([getTranscript(videoId), getVideoTitle(videoId)]);
  } catch (err) {
    return fail(err instanceof TranscriptError ? err.message : "Couldn't load that video.", 422);
  }

  const stream = streamClaude(buildSystemPrompt(title, transcript), [
    { role: "user", content: buildExplainRequest(options) },
  ]);

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Video-Id": videoId,
      "X-Video-Title": encodeURIComponent(title),
    },
  });
}
