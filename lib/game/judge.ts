import { endingsFor } from "./endings";

export type Form = { text: string; roman: string };
export type Item = { id: string; difficulty: "easy" | "medium" | "hard"; native: Form[]; borrowed: string[]; reviewer: string | null };

/** A line to read aloud. Words with an item are the borrowed ones to swap. */
export type Line = { id: string; reviewer: string | null; words: { text: string; roman: string; item?: string }[] };

/** One recording as Saaras wrote it down without word hints and, when that was not enough, with them. */
export type Heard = { plain: string; hinted?: string };

export const LIMIT_MS = 10_000;
export const LINE_LIMIT_MS = 20_000;
const POINTS = { easy: 100, medium: 150, hard: 200 };

/**
 * Letters that sound the same are written as one, so a spelling variant is not marked wrong. Hindi and Marathi: dots under letters
 * (फ़ोन, फोन) and the ways to write a nasal (संगणक, सङ्गणक) make no difference. Telugu, Gujarati and Kannada nasals work the
 * same way. Punjabi: its two nasal signs are one, and doubling is left out. Malayalam: a letter without a vowel is one however it is written.
 */
const SAME: Record<string, string> = { "ঈ": "ই", "ী": "ি", "ঊ": "উ", "ূ": "ু", "ণ": "ন", "শ": "স", "ষ": "স", "ৎ": "ত", "ళ": "ల", "ண": "ன", "\u0a70": "\u0a02", "ൺ": "ണ്", "ൻ": "ന്", "ർ": "ര്", "ൽ": "ല്", "ൾ": "ള്" };
/** Whole words Saaras spells its own way when it plainly heard the right one. */
const SPELLED: [RegExp, string][] = ([["রিকাবি", "রেকাবি"], ["মুঠো phone", "মুঠোফোন"], ["वैद्या", "वैद्य"],
  ["किल्या", "किल्ल्या"], ["द्विचकरी", "द्विचक्री"], ["ஜனல்", "ஜன்னல்"], ["விசிரி", "விசிறி"]] as const)
  .map(([heard, form]) => [new RegExp(`(?<![\\p{L}\\p{M}])${heard}(?![\\p{L}\\p{M}])`, "gu"), form]);
export const fold = (s: string) => SPELLED.reduce((t, [heard, form]) => t.replace(heard, form), s.normalize("NFC").toLowerCase())
  .replace(/[ড\u09a2]\u09bc/g, "র").replace(/য(?!\u09bc)/g, "জ").replace(/[\u0981\u200c\u200d]/g, "")
  .replace(/\u093c/g, "").replace(/\u0901|[ङञणनम]\u094d(?=[क-ह])/g, "\u0902")
  .replace(/[ఙఞణనమ]\u0c4d(?=[క-న])|మ\u0c4d(?!\p{L})/gu, "\u0c02").replace(/ుడి/g, "ుడు")
  .replace(/[\u0abc\u0a3c\u0b3c\u0a71]/g, "").replace(/[ઙઞણનમ]\u0acd(?=[ક-હ])/g, "\u0a82").replace(/[ಙಞಣನಮ]\u0ccd(?=[ಕ-ಹ])/g, "\u0c82")
  .replace(/(\u094dर)\1/g, "$1")
  .replace(/./gu, (c) => SAME[c] ?? c);
export const tokens = (s: string) => fold(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

/** The heard text is this form, whole or with a common ending (কেদারাটা, खुर्चीवर). Latin text takes no ending. */
export const is = endingsFor(fold);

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

/** Whether a transcript made without hints leaves it open what was said: some item has neither its native nor its borrowed word in it. */
export const unsettled = (asked: Item[], transcript: string) =>
  asked.some((item) => { const { right, borrowed } = judge(item, transcript); return !right && !borrowed.length; });

/** Judges what was heard without hints, and turns to what was heard with them only for an item that leaves open. */
export const judgeHeard = (item: Item, { plain, hinted }: Heard) => judge(item, hinted !== undefined && unsettled([item], plain) ? hinted : plain);

/** 100, 150 or 200 by difficulty and up to 20 for speed. The browser reports the time, so it can only ever move those 20. */
export function points(item: Item, right: boolean, tookMs: number) {
  if (!right) return 0;
  const took = Number.isFinite(tookMs) ? Math.min(Math.max(tookMs, 0), LIMIT_MS) : LIMIT_MS;
  return POINTS[item.difficulty] + Math.round(20 * (1 - took / LIMIT_MS));
}

/** Swap it: which of the line's borrowed words were said in their native form, and 100 × swapped ÷ highlighted. */
export function judgeLine(line: Line, items: Item[], heard: Heard) {
  const words = line.words.filter((w) => w.item).map((w) => {
    const item = items.find((i) => i.id === w.item)!;
    return { text: w.text, roman: w.roman, swapped: judgeHeard(item, heard).right, native: item.native };
  });
  return { words, score: Math.round((100 * words.filter((w) => w.swapped).length) / words.length) };
}
