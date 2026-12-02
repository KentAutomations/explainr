// SERVER ONLY: talks to the Claude API and streams the answer back to the browser.

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { ERROR_MARKER } from "./stream";

export const MODEL = "claude-opus-5-5";

// Reads ANTHROPIC_API_KEY from the environment (.env.local) automatically.
const client = new Anthropic();

export const hasApiKey = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** An error whose message is safe and helpful to show the user. */
export class ClaudeError extends Error {}

/**
 * Asks Claude for data in an exact shape (a "structured output"), described
 * with a Zod schema. The API guarantees the reply matches the schema, so the
 * app can use it as data instead of trying to read free text.
 */
export async function askClaudeJSON<Schema extends z.ZodType>(
  schema: Schema,
  system: string,
  prompt: string,
): Promise<z.infer<Schema>> {
  try {
    const response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low", format: betaZodOutputFormat(schema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: [{ role: "user", content: prompt }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      throw new ClaudeError("The AI couldn't complete this request.");
    }
    return response.parsed_output;
  } catch (err) {
    if (err instanceof ClaudeError) throw err;
    console.error("Claude API error:", err);
    throw new ClaudeError(friendlyError(err));
  }
}

function friendlyError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) {
    return "The API key is missing or wrong. Check ANTHROPIC_API_KEY in .env.local.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Too many requests right now. Wait a minute and try again.";
  }
  if (err instanceof Anthropic.APIError) {
    return `The AI service returned an error (${err.status ?? "network"}): ${err.message}`;
  }
  return "Something went wrong talking to the AI. Please try again.";
}

/**
 * Sends a conversation to Claude and returns a stream of the reply's text,
 * ready to hand straight back to the browser.
 */
export function streamClaude(
  system: string,
  messages: Anthropic.Beta.BetaMessageParam[],
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const send = (controller: ReadableStreamDefaultController<Uint8Array>, text: string) =>
    controller.enqueue(encoder.encode(text));

  return new ReadableStream({
    async start(controller) {
      try {
        const stream = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 16000,
          // Summarising is a light task, so low effort keeps it fast and cheap.
          output_config: { effort: "low" },
          // If the model declines a request, the API retries it on a fallback model.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          // Cache the system prompt (rules + transcript) so follow-up questions
          // about the same video reuse it instead of paying for it again.
          system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
          messages,
        });

        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send(controller, event.delta.text);
          }
        }

        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          send(controller, `${ERROR_MARKER}The AI declined to explain this video.`);
        } else if (final.stop_reason === "max_tokens") {
          send(controller, "\n\n_(Cut short: the answer reached its length limit.)_");
        }
      } catch (err) {
        console.error("Claude API error:", err);
        send(controller, ERROR_MARKER + friendlyError(err));
      } finally {
        controller.close();
      }
    },
  });
}
