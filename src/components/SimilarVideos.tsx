"use client";

// "Find similar videos": AI-planned YouTube searches, reranked by the AI.
// Results are saved with the explanation, so reopening it doesn't search again.

import Link from "next/link";
import { useEffect, useState } from "react";
import { updateExplanation } from "@/lib/storage";
import type { SavedExplanation, SimilarResult } from "@/lib/types";
import { thumbnailUrl, watchUrl } from "@/lib/youtube";

const STEPS = [
  "Working out what the video is about…",
  "Searching YouTube…",
  "Comparing the results with this video…",
];

export default function SimilarVideos({ item }: { item: SavedExplanation }) {
  const [result, setResult] = useState<SimilarResult | undefined>(item.similar);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Show progress messages while waiting (the real steps take ~10–20 seconds).
  useEffect(() => {
    if (!loading) return;
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4000);
    return () => clearInterval(timer);
  }, [loading]);

  async function find() {
    setLoading(true);
    setStep(0);
    setError(null);
    try {
      const res = await fetch("/api/similar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId: item.videoId,
          title: item.title,
          explanation: item.explanation,
          language: item.options.language,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as SimilarResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status}).`);
      setResult(data);
      updateExplanation(item.id, { similar: data });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Similar videos</h2>
        {result && !loading && (
          <button type="button" onClick={find} className="text-sm text-muted underline hover:text-ink">
            Search again
          </button>
        )}
      </div>

      {!result && !loading && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-muted">
            The AI works out what this video covers, searches YouTube, then picks the closest matches and
            says why.
          </p>
          <button
            type="button"
            onClick={find}
            className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-fg hover:bg-accent-hover"
          >
            Find similar videos
          </button>
        </div>
      )}

      {loading && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="text-sm text-muted">{STEPS[step]}</p>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="aspect-video w-32 shrink-0 animate-pulse rounded-lg bg-surface-2" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-3 w-4/5 animate-pulse rounded bg-surface-2" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      {result && !loading && (
        <>
          {result.videos.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No good matches found. Try searching again.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {result.videos.map((v) => (
                <li key={v.videoId} className="flex gap-3">
                  <a href={watchUrl(v.videoId)} target="_blank" rel="noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailUrl(v.videoId)}
                      alt=""
                      className="aspect-video w-32 rounded-lg object-cover sm:w-40"
                    />
                  </a>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium leading-snug">{v.title}</p>
                    <p className="text-xs text-muted">{v.channel}</p>
                    <p className="mt-1 text-sm">{v.reason}</p>
                    <div className="mt-1.5 flex gap-3 text-sm">
                      <Link href={`/?v=${v.videoId}`} className="font-medium text-accent hover:underline">
                        Explain this
                      </Link>
                      <a href={watchUrl(v.videoId)} target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
                        Watch on YouTube
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted">Searched for: {result.queries.join(" · ")}</p>
        </>
      )}
    </section>
  );
}
