"use client";

// Personal settings. Changes save instantly to this browser.

import type { ReactNode } from "react";
import StylePicker from "@/components/StylePicker";
import { clearHistory, saveSettings, useHistory, useHydrated, useSettings } from "@/lib/storage";
import { LANGUAGES, LENGTHS, READING_LEVELS } from "@/lib/styles";
import type { Settings, Theme } from "@/lib/types";

const THEMES: { id: Theme; label: string }[] = [
  { id: "system", label: "Match device" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-b border-line pb-8">
      <div>
        <h2 className="font-medium">{title}</h2>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          onClick={() => onChange(o.id)}
          className={`rounded-lg px-3 py-1.5 text-sm ${
            o.id === value ? "bg-accent text-accent-fg" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPage() {
  const settings = useSettings();
  const history = useHistory();
  const hydrated = useHydrated();
  const update = (change: Partial<Settings>) => saveSettings({ ...settings, ...change });

  if (!hydrated) return null;

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted">Changes save automatically, in this browser only.</p>
      </div>

      <Section title="Default explanation style" hint="Picked automatically when you open Explainr.">
        <StylePicker value={settings.defaultStyle} onChange={(defaultStyle) => update({ defaultStyle })} showCustom={false} />
      </Section>

      <Section title="Reading level" hint="How simple the language should be.">
        <Segmented options={READING_LEVELS} value={settings.readingLevel} onChange={(readingLevel) => update({ readingLevel })} />
      </Section>

      <Section title="Length">
        <Segmented options={LENGTHS} value={settings.length} onChange={(length) => update({ length })} />
      </Section>

      <Section title="Language" hint="Explanations are written in this language, whatever language the video is in.">
        <select
          value={settings.language}
          onChange={(e) => update({ language: e.target.value })}
          className="rounded-xl border border-line bg-surface px-3 py-2 outline-none focus:border-accent"
        >
          {LANGUAGES.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </Section>

      <Section title="Appearance">
        <Segmented options={THEMES} value={settings.theme} onChange={(theme) => update({ theme })} />
      </Section>

      <section className="space-y-3">
        <h2 className="font-medium">Your data</h2>
        <p className="text-sm text-muted">
          {history.length} saved explanation{history.length === 1 ? "" : "s"}. Nothing is stored on a server.
        </p>
        <button
          type="button"
          disabled={history.length === 0}
          onClick={() => {
            if (confirm("Delete all saved explanations? This can't be undone.")) clearHistory();
          }}
          className="rounded-lg border border-danger/50 px-3 py-1.5 text-sm text-danger hover:bg-danger/10 disabled:opacity-40"
        >
          Clear history
        </button>
      </section>
    </div>
  );
}
