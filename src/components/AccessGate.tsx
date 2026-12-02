"use client";

// On the live site, asks visitors for the access code before they can use the AI.
// Running locally (no ACCESS_CODE set), this never appears.

import { useEffect, useState, type FormEvent } from "react";
import { setAccessCode, useAccessCode, useHydrated } from "@/lib/storage";

const REPO_URL = "https://github.com/KentAutomations/explainr";

export default function AccessGate() {
  const hydrated = useHydrated();
  const savedCode = useAccessCode();
  const [required, setRequired] = useState(false);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/access")
      .then((r) => r.json())
      .then((d: { required?: boolean }) => setRequired(Boolean(d.required)))
      .catch(() => {});
  }, []);

  if (!hydrated || !required || savedCode) return null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim() || checking) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      if (res.ok) setAccessCode(code.trim());
      else setError("That code isn't right. Check it and try again.");
    } catch {
      setError("Couldn't check the code. Try again.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-bg/90 p-4 backdrop-blur">
      <form
        onSubmit={submit}
        className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-xl"
        aria-labelledby="gate-title"
      >
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-lg font-semibold text-accent-fg">E</div>
        <div>
          <h2 id="gate-title" className="text-xl font-semibold">Welcome to Explainr</h2>
          <p className="mt-1 text-sm text-muted">
            Paste a YouTube link and get the video explained your way. This is a portfolio project that runs
            on a paid AI service, so it&apos;s protected by an access code. You&apos;ll find the code on my CV.
          </p>
        </div>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Access code"
          aria-label="Access code"
          autoFocus
          autoComplete="off"
          className="w-full rounded-xl border border-line bg-bg px-4 py-2.5 outline-none focus:border-accent"
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <button
          type="submit"
          disabled={checking || !code.trim()}
          className="w-full rounded-xl bg-accent py-2.5 font-medium text-accent-fg hover:bg-accent-hover disabled:opacity-50"
        >
          {checking ? "Checking…" : "Enter"}
        </button>
        <p className="text-center text-xs text-muted">
          No code? You can still{" "}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-accent underline">
            read the code and how it works on GitHub
          </a>
          .
        </p>
      </form>
    </div>
  );
}
