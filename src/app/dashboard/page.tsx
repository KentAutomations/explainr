"use client";

// Dashboard: everything you've explained, with search and a few stats.

import Link from "next/link";
import { useMemo, useState } from "react";
import { deleteExplanation, useHistory, useHydrated } from "@/lib/storage";
import { styleLabel } from "@/lib/styles";
import type { StyleId } from "@/lib/types";
import { thumbnailUrl } from "@/lib/youtube";

const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function DashboardPage() {
  const history = useHistory();
  const hydrated = useHydrated();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) => h.title.toLowerCase().includes(q) || h.explanation.toLowerCase().includes(q),
    );
  }, [history, query]);

  const stats = useMemo(() => {
    const questions = history.reduce((n, h) => n + h.chat.filter((m) => m.role === "user").length, 0);
    const counts = new Map<StyleId, number>();
    for (const h of history) counts.set(h.options.style, (counts.get(h.options.style) ?? 0) + 1);
    const favourite = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return { videos: history.length, questions, favourite: favourite ? styleLabel(favourite) : "—" };
  }, [history]);

  if (!hydrated) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">Saved in this browser only.</p>
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Videos explained", stats.videos],
          ["Questions asked", stats.questions],
          ["Favourite style", stats.favourite],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-line bg-surface p-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="text-muted">Nothing here yet.</p>
          <Link href="/" className="mt-3 inline-block rounded-lg bg-accent px-4 py-2 font-medium text-accent-fg">
            Explain your first video
          </Link>
        </div>
      ) : (
        <>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles and explanations…"
            aria-label="Search history"
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 outline-none focus:border-accent sm:max-w-sm"
          />
          {filtered.length === 0 && <p className="text-sm text-muted">No matches for “{query}”.</p>}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((h) => (
              <li key={h.id} className="group relative overflow-hidden rounded-xl border border-line bg-surface">
                <Link href={`/explanation/${h.id}`} className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbnailUrl(h.videoId)} alt="" className="aspect-video w-full object-cover" />
                  <div className="p-4">
                    <p className="line-clamp-2 font-medium leading-snug group-hover:text-accent">{h.title}</p>
                    <p className="mt-2 text-xs text-muted">
                      {styleLabel(h.options.style)} · {dateFormat.format(h.createdAt)}
                      {h.chat.length > 0 && ` · ${h.chat.length / 2} question${h.chat.length === 2 ? "" : "s"}`}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Delete "${h.title}" from your dashboard?`)) deleteExplanation(h.id);
                  }}
                  className="absolute right-2 top-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 focus:opacity-100"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
