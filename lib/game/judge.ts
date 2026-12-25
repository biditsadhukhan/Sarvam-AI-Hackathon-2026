import { ENDINGS } from "@/lib/bengali";

export type Form = { text: string; roman: string };
export type Item = { id: string; difficulty: "easy" | "medium" | "hard"; native: Form[]; borrowed: string[]; reviewer: string | null };

/** A line to read aloud. Words with an item are the borrowed ones to swap. */
export type Line = { id: string; reviewer: string | null; words: { text: string; roman: string; item?: string }[] };

export const LIMIT_MS = 10_000;
export const LINE_LIMIT_MS = 20_000;
const POINTS = { easy: 100, medium: 150, hard: 200 };

/**
 * Letters that sound the same are written as one, so a spelling variant is not marked wrong. Hindi: dots under letters
 * (फ़ोन, फोन) and the ways to write a nasal (संगणक, सङ्गणक) make no difference.
 */
const SAME: Record<string, string> = { "ঈ": "ই", "ী": "ি", "ঊ": "উ", "ূ": "ু", "ণ": "ন", "শ": "স", "ষ": "স", "ৎ": "ত" };
export const fold = (s: string) => s.normalize("NFC").toLowerCase()
  .replace(/[ড\u09a2]\u09bc/g, "র").replace(/য(?!\u09bc)/g, "জ").replace(/[\u0981\u200c\u200d]/g, "")
  .replace(/\u093c/g, "").replace(/\u0901|[ङञणनम]\u094d(?=[क-ह])/g, "\u0902")
  .replace(/./gu, (c) => SAME[c] ?? c);
export const tokens = (s: string) => fold(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const endings = new Set(["", ...ENDINGS.map(fold)]);

/** The heard text is this form, whole or with a common Bengali ending (কেদারাটা, কলমের). Latin text takes no ending. */
export const is = (heard: string, form: string) =>
  heard === form || (/[\u0980-\u09ff]/.test(form) && heard.startsWith(form) && endings.has(heard.slice(form.length)));

/** Finds listed forms in a transcript. Native forms go first, so the ফোন inside "মুঠো ফোন" is not caught as borrowed. */
export function judge(item: Item, transcript: string) {
  const words = tokens(transcript);
  const used = words.map(() => false);
  const search = (forms: string[]) => forms.filter((f) => {
    const form = tokens(f).join("");
    let found = false;
    for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= words.length; i++) {
      if (used.slice(i, i + n).includes(true) || !is(words.slice(i, i + n).join(""), form)) continue;
      used.fill(true, i, i + n);
      found = true;
    }
    return found;
  });
  const native = search(item.native.flatMap((f) => [f.text, f.roman]));
  return { right: native.length > 0, borrowed: search(item.borrowed) };
}

/** 100, 150 or 200 by difficulty and up to 20 for speed. The browser reports the time, so it can only ever move those 20. */
export function points(item: Item, right: boolean, tookMs: number) {
  if (!right) return 0;
  const took = Number.isFinite(tookMs) ? Math.min(Math.max(tookMs, 0), LIMIT_MS) : LIMIT_MS;
  return POINTS[item.difficulty] + Math.round(20 * (1 - took / LIMIT_MS));
}

/** Swap it: which of the line's borrowed words were said in their native form, and 100 × swapped ÷ highlighted. */
export function judgeLine(line: Line, items: Item[], transcript: string) {
  const words = line.words.filter((w) => w.item).map((w) => {
    const item = items.find((i) => i.id === w.item)!;
    return { text: w.text, roman: w.roman, swapped: judge(item, transcript).right, native: item.native };
  });
  return { words, score: Math.round((100 * words.filter((w) => w.swapped).length) / words.length) };
}
