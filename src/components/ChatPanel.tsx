"use client";

// "Ask about this video": follow-up questions answered by the AI, using the
// transcript and the conversation so far. Saved with the explanation.

import { useState } from "react";
import ExplanationText from "./ExplanationText";
import { updateExplanation } from "@/lib/storage";
import { readTextStream } from "@/lib/stream";
import type { ChatMessage, SavedExplanation } from "@/lib/types";

const SUGGESTIONS = [
  "What's the single most important takeaway?",
  "Explain the hardest part again, more simply",
  "Quiz me on this video",
];

export default function ChatPanel({
  item,
  onSeek,
}: {
  item: SavedExplanation;
  onSeek: (seconds: number) => void;
}) {
  const [chat, setChat] = useState<ChatMessage[]>(item.chat);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = pending !== null;

  async function ask(question: string) {
    question = question.trim();
    if (!question || busy) return;

    const history = chat;
    setChat([...history, { role: "user", content: question }]);
    setInput("");
    setError(null);
    setPending("");

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId: item.videoId,
          title: item.title,
          options: item.options,
          explanation: item.explanation,
          chat: history,
          question,
        }),
      });
      const answer = await readTextStream(res, setPending);
      const next: ChatMessage[] = [
        ...history,
        { role: "user", content: question },
        { role: "assistant", content: answer },
      ];
      setChat(next);
      updateExplanation(item.id, { chat: next });
    } catch (err) {
      setChat(history);
      setInput(question);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-base font-semibold">Ask about this video</h2>

      {chat.length > 0 && (
        <ol className="mt-4 space-y-4">
          {chat.map((m, i) => (
            <li key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              {m.role === "user" ? (
                <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-accent px-4 py-2 text-accent-fg">
                  {m.content}
                </p>
              ) : (
                <ExplanationText text={m.content} onSeek={onSeek} />
              )}
            </li>
          ))}
          {busy && (
            <li>
              {pending ? (
                <ExplanationText text={pending} onSeek={onSeek} />
              ) : (
                <p className="text-sm text-muted">Thinking…</p>
              )}
            </li>
          )}
        </ol>
      )}

      {chat.length === 0 && !busy && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-accent"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. What did they mean at 4:30?"
          maxLength={1000}
          disabled={busy}
          className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </section>
  );
}
