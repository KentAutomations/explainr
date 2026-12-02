"use client";

// Saves settings and history in the browser (localStorage), so there's no
// login or database yet. Version 2 could move this to real user accounts.
//
// The React hooks use useSyncExternalStore, which keeps every page in sync
// when settings or history change.

import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS } from "./styles";
import type { SavedExplanation, Settings } from "./types";

const SETTINGS_KEY = "explainr.settings.v1";
const HISTORY_KEY = "explainr.history.v1";
const ACCESS_KEY = "explainr.access.v1";
const CHANGE_EVENT = "explainr:storage";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Storage blocked (e.g. some private windows) — use defaults.
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // Storage full or blocked.
  } finally {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange); // changes from other tabs
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Snapshots are cached by their raw text so React sees a stable value
// until the stored data actually changes.
let settingsRaw: string | null | undefined;
let settingsValue: Settings = DEFAULT_SETTINGS;
function settingsSnapshot(): Settings {
  const raw = read(SETTINGS_KEY);
  if (raw !== settingsRaw) {
    settingsRaw = raw;
    try {
      settingsValue = raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      settingsValue = DEFAULT_SETTINGS;
    }
  }
  return settingsValue;
}

const EMPTY: SavedExplanation[] = [];
let historyRaw: string | null | undefined;
let historyValue: SavedExplanation[] = EMPTY;
function historySnapshot(): SavedExplanation[] {
  const raw = read(HISTORY_KEY);
  if (raw !== historyRaw) {
    historyRaw = raw;
    try {
      const parsed = raw ? JSON.parse(raw) : EMPTY;
      historyValue = Array.isArray(parsed) ? parsed : EMPTY;
    } catch {
      historyValue = EMPTY;
    }
  }
  return historyValue;
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, settingsSnapshot, () => DEFAULT_SETTINGS);
}

export function useHistory(): SavedExplanation[] {
  return useSyncExternalStore(subscribe, historySnapshot, () => EMPTY);
}

/** False during the server render, true once running in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** The live site's access code, remembered after it's entered once. */
export function useAccessCode(): string | null {
  return useSyncExternalStore(subscribe, getAccessCode, () => null);
}

export function getAccessCode(): string | null {
  return read(ACCESS_KEY);
}

export function setAccessCode(code: string) {
  try {
    localStorage.setItem(ACCESS_KEY, code);
  } catch {
    // Storage blocked: the code will be asked for again next time.
  } finally {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

export function clearAccessCode() {
  try {
    localStorage.removeItem(ACCESS_KEY);
  } catch {
    // Nothing to clear.
  } finally {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

export function saveSettings(settings: Settings) {
  write(SETTINGS_KEY, settings);
}

/** Adds a new explanation to the top of history, or updates an existing one in place. */
export function saveExplanation(item: SavedExplanation): boolean {
  const items = historySnapshot();
  const exists = items.some((i) => i.id === item.id);
  return write(
    HISTORY_KEY,
    exists ? items.map((i) => (i.id === item.id ? item : i)) : [item, ...items],
  );
}

/**
 * Changes some fields of a saved explanation, starting from the latest saved
 * copy, so separate updates (chat, similar videos) never overwrite each other.
 */
export function updateExplanation(id: string, changes: Partial<SavedExplanation>): boolean {
  const items = historySnapshot();
  if (!items.some((i) => i.id === id)) return false;
  return write(
    HISTORY_KEY,
    items.map((i) => (i.id === id ? { ...i, ...changes } : i)),
  );
}

export function deleteExplanation(id: string) {
  write(HISTORY_KEY, historySnapshot().filter((i) => i.id !== id));
}

export function clearHistory() {
  write(HISTORY_KEY, []);
}
