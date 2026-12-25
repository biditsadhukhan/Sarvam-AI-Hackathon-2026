import "server-only";
import words from "@/data/game-words.json";
import lines from "@/data/game-lines.json";
import type { Item, Line } from "./judge";

export const LANGUAGES = { bn: "bn-IN" } as const; // game code → Sarvam code; the others follow once their words are reviewed
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (x: unknown): x is Language => typeof x === "string" && Object.hasOwn(LANGUAGES, x);

/** Words nobody has reviewed are playable while developing and on preview links, never on the live site. */
export const DRAFTS = process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview" || process.env.GAME_DRAFT_WORDS === "1";

export const liveItems = (language: Language): Item[] => (words[language] as Item[]).filter((i) => i.reviewer || DRAFTS);

/** A line can be played once it is reviewed itself and so is every word to swap in it. */
export function liveLines(language: Language): Line[] {
  const ids = new Set(liveItems(language).map((i) => i.id));
  return (lines[language] as Line[]).filter((l) => (l.reviewer || DRAFTS) && l.words.every((w) => !w.item || ids.has(w.item)));
}
