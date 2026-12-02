"use client";

import { STYLES } from "@/lib/styles";
import type { StyleId } from "@/lib/types";

export default function StylePicker({
  value,
  onChange,
  custom,
  onCustomChange,
  showCustom = true,
}: {
  value: StyleId;
  onChange: (style: StyleId) => void;
  custom?: string;
  onCustomChange?: (text: string) => void;
  showCustom?: boolean;
}) {
  const styles = showCustom ? STYLES : STYLES.filter((s) => s.id !== "custom");
  return (
    <div className="space-y-3">
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {styles.map((s) => {
          const selected = s.id === value;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(s.id)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                selected ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-accent"
              }`}
            >
              <span className="block text-sm font-medium">{s.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{s.description}</span>
            </button>
          );
        })}
      </div>
      {value === "custom" && onCustomChange && (
        <textarea
          value={custom}
          onChange={(e) => onCustomChange(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder='e.g. "Explain it using football analogies" or "Like a pirate, but keep it accurate"'
          className="w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none focus:border-accent"
        />
      )}
    </div>
  );
}
