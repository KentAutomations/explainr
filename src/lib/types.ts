// Shared data shapes used across the app (both the website and the server).

export type StyleId = "simple" | "bullets" | "study" | "steps" | "custom";
export type ReadingLevel = "age8" | "age12" | "age16" | "adult" | "expert";
export type Length = "short" | "medium" | "detailed";
export type Theme = "system" | "light" | "dark";

/** The user's personal settings, saved in their browser. */
export interface Settings {
  defaultStyle: StyleId;
  readingLevel: ReadingLevel;
  length: Length;
  language: string;
  theme: Theme;
}

/** Everything that controls *how* a video gets explained. */
export interface ExplainOptions {
  style: StyleId;
  customInstruction?: string;
  readingLevel: ReadingLevel;
  length: Length;
  language: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** A recommended video from "Find similar videos". */
export interface SimilarVideo {
  videoId: string;
  title: string;
  channel: string;
  reason: string;
}

export interface SimilarResult {
  queries: string[];
  videos: SimilarVideo[];
  foundAt: number;
}

/** One explained video, as stored in the dashboard history. */
export interface SavedExplanation {
  id: string;
  videoId: string;
  title: string;
  options: ExplainOptions;
  explanation: string;
  chat: ChatMessage[];
  similar?: SimilarResult;
  createdAt: number;
}
