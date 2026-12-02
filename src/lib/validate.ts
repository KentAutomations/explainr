// SERVER ONLY: checks that requests from the browser are sensible before we
// spend money sending them to the AI. Never trust input just because our own
// website sent it — anyone can call the API directly.

import { LENGTHS, READING_LEVELS, STYLES } from "./styles";
import type { ChatMessage, ExplainOptions } from "./types";

type Raw = Record<string, unknown>;

export function parseOptions(raw: Raw): ExplainOptions | string {
  const style = STYLES.find((s) => s.id === raw.style)?.id;
  const readingLevel = READING_LEVELS.find((r) => r.id === raw.readingLevel)?.id;
  const length = LENGTHS.find((l) => l.id === raw.length)?.id;
  if (!style || !readingLevel || !length) return "Unknown explanation settings.";

  const language =
    typeof raw.language === "string" && raw.language.trim()
      ? raw.language.trim().slice(0, 40)
      : "English";

  const customInstruction =
    typeof raw.customInstruction === "string" ? raw.customInstruction.trim().slice(0, 500) : "";
  if (style === "custom" && !customInstruction) {
    return "Write how you'd like the video explained.";
  }

  return {
    style,
    readingLevel,
    length,
    language,
    customInstruction: style === "custom" ? customInstruction : undefined,
  };
}

export function parseChat(raw: unknown): ChatMessage[] | string {
  if (!Array.isArray(raw)) return "Chat history is missing.";
  if (raw.length > 40) return "This chat is too long. Start a new explanation to keep asking.";
  const chat: ChatMessage[] = [];
  for (const [i, m] of raw.entries()) {
    const expectedRole = i % 2 === 0 ? "user" : "assistant";
    if (!m || m.role !== expectedRole || typeof m.content !== "string" || m.content.length > 20000) {
      return "Chat history is invalid.";
    }
    chat.push({ role: m.role, content: m.content });
  }
  return chat;
}

export const isRecord = (v: unknown): v is Raw =>
  typeof v === "object" && v !== null && !Array.isArray(v);
