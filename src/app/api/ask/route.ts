// POST /api/ask
// Answers a follow-up question about a video that's already been explained.
// The conversation is rebuilt as: explain request -> explanation -> earlier
// questions and answers -> new question, so the AI has the full context.

import { NextResponse } from "next/server";
import { requireAccess } from "@/lib/access";
import { hasApiKey, streamClaude } from "@/lib/claude";
import { buildExplainRequest, buildFollowUp, buildSystemPrompt } from "@/lib/prompts";
import { getTranscript, TranscriptError } from "@/lib/transcript";
import { isRecord, parseChat, parseOptions } from "@/lib/validate";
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
  if (!isRecord(body) || !isRecord(body.options)) return fail("Invalid request.");

  const videoId = typeof body.videoId === "string" ? extractVideoId(body.videoId) : null;
  if (!videoId) return fail("Unknown video.");

  const options = parseOptions(body.options);
  if (typeof options === "string") return fail(options);

  const chat = parseChat(body.chat);
  if (typeof chat === "string") return fail(chat);

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question) return fail("Type a question first.");
  if (question.length > 1000) return fail("That question is too long (1,000 characters max).");

  const explanation = typeof body.explanation === "string" ? body.explanation.slice(0, 30000) : "";
  const title = typeof body.title === "string" ? body.title.slice(0, 300) : "Untitled video";

  let transcript: string;
  try {
    transcript = await getTranscript(videoId);
  } catch (err) {
    return fail(err instanceof TranscriptError ? err.message : "Couldn't load that video.", 422);
  }

  const stream = streamClaude(buildSystemPrompt(title, transcript), [
    { role: "user", content: buildExplainRequest(options) },
    { role: "assistant", content: explanation },
    ...chat,
    { role: "user", content: buildFollowUp(question, options) },
  ]);

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
