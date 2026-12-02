"use client";

// Home page: paste a link, choose a style, get an explanation.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import StylePicker from "@/components/StylePicker";
import Workspace from "@/components/Workspace";
import { saveExplanation, useSettings } from "@/lib/storage";
import { readTextStream } from "@/lib/stream";
import { lengthLabel, readingLabel } from "@/lib/styles";
import type { ExplainOptions, SavedExplanation, StyleId } from "@/lib/types";
import { extractVideoId, watchUrl } from "@/lib/youtube";

export default function HomePage() {
  // useSearchParams needs a Suspense boundary in Next.js.
  return (
    <Suspense>
      <HomeFromUrl />
    </Suspense>
  );
}

/**
 * Restarts the page when the ?v= link changes (e.g. clicking "Explain this"
 * on a similar video while already on the home page).
 */
function HomeFromUrl() {
  const prefillId = useSearchParams().get("v");
  return <Home key={prefillId ?? ""} prefillId={prefillId} />;
}

function Home({ prefillId }: { prefillId: string | null }) {
  const settings = useSettings();

  const [input, setInput] = useState(prefillId ? watchUrl(prefillId) : "");
  const [chosenStyle, setChosenStyle] = useState<StyleId | null>(null);
  const style = chosenStyle ?? settings.defaultStyle;
  const [custom, setCustom] = useState("");
  const [result, setResult] = useState<SavedExplanation | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notSaved, setNotSaved] = useState(false);

  async function explain(e: FormEvent) {
    e.preventDefault();
    if (streaming) return;

    const videoId = extractVideoId(input);
    if (!videoId) return setError("That doesn't look like a YouTube link.");
    if (style === "custom" && !custom.trim()) return setError("Write how you'd like it explained.");

    const options: ExplainOptions = {
      style,
      customInstruction: style === "custom" ? custom.trim() : undefined,
      readingLevel: settings.readingLevel,
      length: settings.length,
      language: settings.language,
    };

    setError(null);
    setNotSaved(false);
    setStreaming(true);
    let current: SavedExplanation = {
      id: crypto.randomUUID(),
      videoId,
      title: "Loading video…",
      options,
      explanation: "",
      chat: [],
      createdAt: Date.now(),
    };
    setResult(current);

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input, ...options }),
      });
      const title = decodeURIComponent(res.headers.get("X-Video-Title") ?? "");
      if (title) current = { ...current, title };
      setResult(current);

      const text = await readTextStream(res, (soFar) => setResult({ ...current, explanation: soFar }));
      current = { ...current, explanation: text };
      setResult(current);
      setNotSaved(!saveExplanation(current));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="space-y-8">
      {!result && (
        <div className="max-w-2xl pt-6">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Understand any video, explained your way.
          </h1>
          <p className="mt-3 text-muted">
            Paste a YouTube link. Explainr reads the transcript and explains it simply, as study notes,
            as steps to follow, or however you ask. Then ask it anything about the video.
          </p>
        </div>
      )}

      <form onSubmit={explain} className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste a YouTube link…"
            aria-label="YouTube link"
            className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 py-3 outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            className="rounded-xl bg-accent px-6 py-3 font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50"
          >
            {streaming ? "Explaining…" : "Explain"}
          </button>
        </div>

        <StylePicker value={style} onChange={setChosenStyle} custom={custom} onCustomChange={setCustom} />

        <p className="text-sm text-muted">
          Reading level {readingLabel(settings.readingLevel)} · {lengthLabel(settings.length)} ·{" "}
          {settings.language} ·{" "}
          <Link href="/settings" className="text-accent underline">
            change
          </Link>
        </p>

        {error && (
          <p role="alert" className="rounded-lg border border-danger/40 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </form>

      {notSaved && (
        <p className="text-sm text-danger">
          Couldn&apos;t save this to your dashboard. Your browser storage may be full or blocked.
        </p>
      )}

      {result && <Workspace key={result.id} item={result} streaming={streaming} />}
    </div>
  );
}
