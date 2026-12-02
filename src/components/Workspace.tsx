"use client";

// The main "explained video" view: video player on one side, explanation and
// follow-up chat on the other. Used on the home page and on saved explanations.

import Link from "next/link";
import { useRef, useState } from "react";
import ChatPanel from "./ChatPanel";
import ExplanationText from "./ExplanationText";
import SimilarVideos from "./SimilarVideos";
import { lengthLabel, readingLabel, styleLabel } from "@/lib/styles";
import type { SavedExplanation } from "@/lib/types";
import { watchUrl } from "@/lib/youtube";

const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";

export default function Workspace({
  item,
  streaming = false,
}: {
  item: SavedExplanation;
  streaming?: boolean;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [copied, setCopied] = useState(false);

  /**
   * YouTube's embedded player ignores commands until the page says it's
   * "listening". We send that when the player loads (and again before seeking).
   */
  function handshake() {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
      PLAYER_ORIGIN,
    );
  }

  /** Jumps the embedded YouTube player to a time, using YouTube's player commands. */
  function seek(seconds: number) {
    const frame = iframeRef.current;
    const player = frame?.contentWindow;
    if (!frame || !player) return;
    const command = (func: string, args: unknown[] = []) =>
      player.postMessage(JSON.stringify({ event: "command", func, args }), PLAYER_ORIGIN);
    handshake();
    command("seekTo", [seconds, true]);
    command("playVideo");
    frame.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${item.title}\n${watchUrl(item.videoId)}\n\n${item.explanation}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked — nothing useful to do.
    }
  }

  const { options } = item;
  const tags = [
    options.style === "custom" ? `"${options.customInstruction}"` : styleLabel(options.style),
    readingLabel(options.readingLevel),
    lengthLabel(options.length),
    options.language,
  ];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="space-y-3 lg:sticky lg:top-20">
        <div className="aspect-video overflow-hidden rounded-xl border border-line bg-black">
          <iframe
            ref={iframeRef}
            src={`${PLAYER_ORIGIN}/embed/${item.videoId}?enablejsapi=1&rel=0`}
            title={item.title}
            onLoad={handshake}
            className="h-full w-full"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
        <h1 className="text-lg font-semibold leading-snug">{item.title}</h1>
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span key={t} className="max-w-full truncate rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-muted">
              {t}
            </span>
          ))}
        </div>
        {!streaming && (
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" onClick={copy} className="rounded-lg border border-line px-3 py-1.5 hover:border-accent">
              {copied ? "Copied!" : "Copy explanation"}
            </button>
            <Link href={`/?v=${item.videoId}`} className="rounded-lg border border-line px-3 py-1.5 hover:border-accent">
              Explain another way
            </Link>
            <a
              href={watchUrl(item.videoId)}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-line px-3 py-1.5 hover:border-accent"
            >
              Open on YouTube
            </a>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-6">
        <section className="rounded-xl border border-line bg-surface p-5 sm:p-6" aria-live="polite">
          {item.explanation ? (
            <ExplanationText text={item.explanation} onSeek={seek} />
          ) : (
            <div className="space-y-3" aria-label="Loading">
              <p className="text-sm text-muted">Reading the transcript and writing your explanation…</p>
              {[90, 75, 85, 60].map((w) => (
                <div key={w} className="h-3 animate-pulse rounded bg-surface-2" style={{ width: `${w}%` }} />
              ))}
            </div>
          )}
        </section>
        {!streaming && <ChatPanel key={item.id} item={item} onSeek={seek} />}
        {!streaming && <SimilarVideos key={`similar-${item.id}`} item={item} />}
      </div>
    </div>
  );
}
