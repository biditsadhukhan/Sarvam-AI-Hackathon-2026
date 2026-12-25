export type Word = { text: string; drawing?: string };
export type Page = { id: string; day: string; letter: string; words: [Word, Word]; rhyme: string };
type Saved = { pages: Page[]; warmedUp?: string };

const KEY = "borno-khata";
export const today = () => new Date().toLocaleDateString("en-CA"); // local yyyy-mm-dd

export function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (Array.isArray(s?.pages)) return s;
  } catch {}
  return { pages: [] };
}
/** False when the browser has no room or blocks storage. */
export function save(s: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
