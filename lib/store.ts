import type { Language } from "./game/languages";
import type { Part } from "./story/parts";

export type Word = { text: string; drawing?: string };
export type Page = { id: string; day: string; letter: string; /** Two, and fewer for a letter that few words are written with. */ words: Word[]; rhyme: string; story?: Part[]; /** Bengali when missing: the first pages had no other. */ language?: Language };
export const languageOf = (p: Page): Language => p.language ?? "bn";
/** `warmedUp` is the last day that began with the letter before, by language. The first version kept one day, for Bengali. */
type Saved = { pages: Page[]; warmedUp: Partial<Record<Language, string>> };

const KEY = "borno-khata";
export const today = () => new Date().toLocaleDateString("en-CA"); // local yyyy-mm-dd

export function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (Array.isArray(s?.pages)) return { pages: s.pages, warmedUp: typeof s.warmedUp === "string" ? { bn: s.warmedUp } : s.warmedUp ?? {} };
  } catch {}
  return { pages: [], warmedUp: {} };
}
/** False when the browser has no room or blocks storage. */
export function save(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
