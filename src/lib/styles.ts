// The explanation styles, reading levels and lengths a user can choose.
// Each one carries the instruction that gets sent to the AI.

import type { Length, ReadingLevel, Settings, StyleId } from "./types";

export const STYLES: {
  id: StyleId;
  label: string;
  description: string;
  instruction: string;
}[] = [
  {
    id: "simple",
    label: "Explain it simply",
    description: "Plain words, no jargon, like a friend explaining it.",
    instruction:
      "Explain what the video is about and its main ideas in simple, friendly language. Avoid jargon; if a technical word is unavoidable, explain it in brackets. Use short paragraphs and an everyday analogy where it helps.",
  },
  {
    id: "bullets",
    label: "Quick summary",
    description: "The key points as short bullets.",
    instruction:
      "Give a one-sentence overview, then the key points as a bulleted list. Each bullet is one idea in one or two short sentences.",
  },
  {
    id: "study",
    label: "Study notes",
    description: "Headings, key terms and a mini quiz.",
    instruction:
      "Write revision-style study notes: a heading for each main section of the video, key terms in bold with a short definition, then a 'Test yourself' section of 3 to 5 questions, with the answers under a separate 'Answers' heading at the very end.",
  },
  {
    id: "steps",
    label: "Step-by-step",
    description: "Turn a tutorial into steps you can follow.",
    instruction:
      "Turn the video into a numbered list of practical steps someone could follow without watching. Include any specific settings, numbers, commands or ingredients mentioned. If the video is not a how-to, say so in one line and give its ideas in the order they're presented instead.",
  },
  {
    id: "custom",
    label: "My own way",
    description: "Tell the AI exactly how you want it explained.",
    instruction: "",
  },
];

export const READING_LEVELS: {
  id: ReadingLevel;
  label: string;
  instruction: string;
}[] = [
  { id: "age8", label: "Age 8", instruction: "Write so an 8-year-old could follow it: very short sentences and the simplest words." },
  { id: "age12", label: "Age 12", instruction: "Write for a 12-year-old: simple words and short sentences." },
  { id: "age16", label: "Age 16", instruction: "Write for a 16-year-old student: clear and plain, with subject terms explained." },
  { id: "adult", label: "Adult", instruction: "Write for a general adult reader." },
  { id: "expert", label: "Expert", instruction: "Write for someone who already knows the subject: technical terms are fine, be precise and dense." },
];

export const LENGTHS: { id: Length; label: string; instruction: string }[] = [
  { id: "short", label: "Short", instruction: "Keep it short: about 150 words." },
  { id: "medium", label: "Medium", instruction: "Aim for about 300 to 450 words." },
  { id: "detailed", label: "Detailed", instruction: "Be thorough and cover every main point, up to about 900 words." },
];

export const LANGUAGES = [
  "English", "Spanish", "French", "German", "Italian", "Portuguese",
  "Polish", "Arabic", "Urdu", "Hindi", "Chinese", "Japanese",
];

export const DEFAULT_SETTINGS: Settings = {
  defaultStyle: "simple",
  readingLevel: "age12",
  length: "medium",
  language: "English",
  theme: "system",
};

export const styleLabel = (id: StyleId) =>
  STYLES.find((s) => s.id === id)?.label ?? id;
export const readingLabel = (id: ReadingLevel) =>
  READING_LEVELS.find((r) => r.id === id)?.label ?? id;
export const lengthLabel = (id: Length) =>
  LENGTHS.find((l) => l.id === id)?.label ?? id;
