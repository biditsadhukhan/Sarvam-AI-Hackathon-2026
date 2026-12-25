import "server-only";
import words from "@/data/game-words.json";
import type { Item } from "./judge";

export const LANGUAGES = { bn: "bn-IN" } as const; // game code → Sarvam code; the others follow once their words are reviewed
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (x: unknown): x is Language => typeof x === "string" && Object.hasOwn(LANGUAGES, x);

/** Words nobody has reviewed are playable while developing and on preview links, never on the live site. */
export const DRAFTS = process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview" || process.env.GAME_DRAFT_WORDS === "1";

export const liveItems = (language: Language): Item[] => (words[language] as Item[]).filter((i) => i.reviewer || DRAFTS);
