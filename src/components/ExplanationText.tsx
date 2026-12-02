"use client";

// Shows AI text (Markdown) and turns timestamps like [3:05] into buttons
// that jump the video to that moment.

import ReactMarkdown from "react-markdown";
import { parseTime } from "@/lib/youtube";

// Matches [3:05] or [1:02:15] — but not ones that are already links.
const TIMESTAMP = /\[(\d{1,2}:\d{2}(?::\d{2})?)\](?!\()/g;

export default function ExplanationText({
  text,
  onSeek,
}: {
  text: string;
  onSeek: (seconds: number) => void;
}) {
  const linked = text.replace(TIMESTAMP, (match, stamp: string) => {
    const seconds = parseTime(stamp);
    return seconds === null ? match : `[${stamp}](#t=${seconds})`;
  });

  return (
    <div className="md">
      <ReactMarkdown
        components={{
          a: ({ href, children }) =>
            href?.startsWith("#t=") ? (
              <button
                type="button"
                className="ts"
                title="Jump to this moment"
                onClick={() => onSeek(Number(href.slice(3)))}
              >
                {children}
              </button>
            ) : (
              <a href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            ),
        }}
      >
        {linked}
      </ReactMarkdown>
    </div>
  );
}
