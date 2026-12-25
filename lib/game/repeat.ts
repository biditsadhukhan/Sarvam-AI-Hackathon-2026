import { fold, judge, tokens } from "./judge";

/** Something shown and spoken for the learner to say back. `forms` are the ways to say it that count. */
export type Say = { id: string; kind: "letter" | "word" | "line"; text: string; forms: string[] };
export type LearnLine = { id: string; text: string; roman: string; en: string; reviewer: string | null };

/** 1 when the two are the same, 0 when nothing matches: 1 − edits ÷ longer length. */
export function likeness(a: string, b: string) {
  const x = [...a], y = [...b];
  let row = y.map((_, j) => j + 1);
  x.forEach((c, i) => {
    let corner = i, left = i + 1;
    row = row.map((up, j) => { const best = Math.min(up + 1, left + 1, corner + (c === y[j] ? 0 : 1)); corner = up; return (left = best); });
  });
  return x.length && y.length ? 1 - row[y.length - 1] / Math.max(x.length, y.length) : 0;
}

/** Letters whose names Saaras mixes up, even when a clear voice says them. Written in Bengali, meant for the same places in every script. */
const place = (c: string) => (c < "\u0900" ? -1 : c.codePointAt(0)! % 0x80);
const SOUND = ["ইঈ", "উঊওঔ", "এঐ", "ঐও", "ঋর", "জযঝছ", "শষস", "কখ", "গঘ", "চছ", "টঠতথ", "ডঢদধড়ঢ়", "পফ", "বভ", "ণন", "\u098e\u098f", "\u0992\u0993", "\u09b2\u09b3\u09b4", "\u09b0\u09b1", "\u09ac\u09b5"].map((g) => [...g].map(place));
/** A Bengali letter's name can also come back as the number it sounds like: ছ as 6 (ছয়), ন as 9 (নয়), ফ as 4 ("four"). */
const NUMBERS: Record<string, string> = { 2: "দ", 4: "ফ", 6: "ছ", 9: "ন" };
const alike = (a: string, b: string): boolean => a === b || (a in TONE && alike(TONE[a], b)) || (!!a && !!b && SOUND.some((g) => g.includes(place(a)) && g.includes(place(b))));

/**
 * One spelling for sounds that learners and Saaras mix up: breathy and plain consonants (भ, ब), tongue-back and dental ones (ট, ত),
 * long and short vowels, single and double letters. It works for every script here, because Unicode lays them all out the same way.
 */
const PLAIN: Record<number, number> = { 0x16: 0x15, 0x18: 0x17, 0x1b: 0x1a, 0x1d: 0x1c, 0x1f: 0x24, 0x20: 0x24, 0x25: 0x24, 0x21: 0x26, 0x22: 0x26, 0x27: 0x26,
  0x23: 0x28, 0x29: 0x28, 0x2b: 0x2a, 0x2d: 0x2c, 0x31: 0x30, 0x33: 0x32, 0x34: 0x32, 0x36: 0x38, 0x37: 0x38, 0x40: 0x3f, 0x42: 0x41, 0x47: 0x46, 0x4b: 0x4a, 0x02: 0x2e };
/** Punjabi says its breathy letters as plain ones with a tone, so ਘਰ is rightly heard as ਕਰ. */
const TONE: Record<string, string> = { "ਘ": "ਕ", "ਝ": "ਚ", "ਢ": "ਟ", "ਧ": "ਤ", "ਭ": "ਪ" };
export const sound = (s: string) => [...s].map((said) => {
  const c = TONE[said] ?? said, code = c.codePointAt(0)!, at = code % 0x80;
  return code < 0x900 || code >= 0xd80 ? c : at === 0x4d ? "" : String.fromCodePoint(code - at + (PLAIN[at] ?? at));
}).join("").replace(/(.)\1/gu, "$1");

/**
 * Whether the learner said it. They have just heard it, so this is kinder than the game's `judge`: a word may be slightly off,
 * and a line may miss a small word, but another word or half a line does not pass.
 */
export function repeated(kind: Say["kind"], forms: string[], heard: string) {
  const words = tokens(heard);
  if (!words.length) return false;
  if (kind === "letter") return words.some((w) => [...w].length <= 3 && forms.some((f) => alike(fold(f)[0], NUMBERS[w] ?? w[0])));
  if (kind === "line") return forms.some((f) => likeness(tokens(f).join(""), words.join("")) >= 0.75);
  if (judge({ id: "", difficulty: "easy", reviewer: null, borrowed: [], native: forms.map((text) => ({ text, roman: text })) }, heard).right) return true;
  return forms.some((f) => {
    const form = sound(tokens(f).join(""));
    return words.some((_, i) => [1, 2, 3].some((n) => i + n <= words.length && likeness(form, sound(words.slice(i, i + n).join(""))) >= 0.8));
  });
}
