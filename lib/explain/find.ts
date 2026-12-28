import HEALTH from "@/data/health-words.json";
import INSURANCE from "@/data/insurance-words.json";
import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import { bare, split } from "@/lib/mirror/read";

/**
 * Who is being spoken to. A patient or a grandmother may miss English and formal words alike; radio news keeps formal words and avoids English ones.
 * A customer hears words that stand in the policy and have to stay, so those are explained and not replaced.
 */
export const LISTENERS = ["patient", "grandmother", "customer", "news"] as const;
export type Listener = (typeof LISTENERS)[number];
export const isListener = (x: unknown): x is Listener => LISTENERS.includes(x as Listener);

export type Easy = { text: string; roman: string };
/** `by` says where the easier words come from: a person checked them, they are on our list but unchecked, or a language model proposed them. */
export type By = "person" | "list" | "ai";
export const BY: Record<By, Text> = { person: "Checked by a person", list: "From our own list", ai: "Suggested by AI" };
/** Words `from` up to and including `to` of what was said. Without `easy`, no safe replacement is known. */
export type Hard = { from: number; to: number; said: string; easy?: Easy; by: By };

export type Entry = { hard: string[]; easy: Easy; reviewer: string | null };
const LISTS = { health: HEALTH, insurance: INSURANCE } as Record<string, Partial<Record<Language, Entry[]>>>;
export type List = "health" | "insurance";
export const entries = (language: Language, list: List = "health") => LISTS[list][language] ?? [];

/** English words that nearly everyone in India uses. Models like to flag them. */
const EVERYDAY = new Set("bp blood pressure sugar ors doctor nurse hospital tablet injection tb hiv x-ray test report phone mobile bus school asha anm phc camp card number pressure operation medicine policy insurance company bank form".split(" "));

/** Spelling that differs from one writer to the next: the dot under a letter, joiners and case. */
const plain = (s: string) => bare(s).normalize("NFC").replace(/[\u093c\u09bc\u200c\u200d]/g, "").toLowerCase();
/** The word itself, without an ending written after a hyphen: "infection-এর". */
const root = (s: string) => (/^\p{Script=Latin}/u.test(bare(s)) ? plain(s).replace(/-[^\p{Script=Latin}]*$/u, "") : plain(s));

/** Whether a word said is this one. Hindi writes its endings apart; elsewhere a long word may carry a short ending: রক্তচাপের. */
const fits = (said: string, form: string, language: Language) => {
  const a = root(said), b = plain(form);
  return a === b || (language !== "hi" && b.length >= 4 && !/^\p{Script=Latin}/u.test(b) && a.startsWith(b) && a.length - b.length <= 4);
};

/** The hard words our own list knows, longest first, so that "high blood pressure" is one entry. */
export function listed(words: string[], language: Language, list: List = "health"): Hard[] {
  const forms = entries(language, list).flatMap((e) => e.hard.map((h) => ({ parts: h.split(" "), e }))).sort((a, b) => b.parts.length - a.parts.length);
  const out: Hard[] = [];
  for (let i = 0; i < words.length; i++) {
    const hit = forms.find(({ parts }) => parts.every((p, k) => i + k < words.length && (k === parts.length - 1 ? fits(words[i + k], p, language) : root(words[i + k]) === plain(p))));
    if (!hit) continue;
    const to = i + hit.parts.length - 1;
    out.push({ from: i, to, said: said(words, i, to), easy: hit.e.easy, by: hit.e.reviewer ? "person" : "list" });
    i = to;
  }
  return out;
}
const said = (words: string[], from: number, to: number) => words.slice(from, to + 1).map(bare).join(" ");

/**
 * Reads a model's lines, "3-4 | easier words | in English letters", and keeps what is safe to show.
 * Numbers are never touched, so that no dose changes, and a name or measure next to one is not either.
 * For news only words in English letters count. A model may repeat the word after its number, "2 heavy | ভারী | bhari"; a line whose word is
 * not the one with that number is left out.
 */
export const LINE = /^\W*(\d+)(?:\s*[-–]\s*(\d+))?(?:[ \t.):]+([^|\n]*?))?\s*\|/m;
export function proposed(text: string, words: string[], letters: string, news = false): Hard[] {
  const own = new RegExp(`[${letters}]`), out: Hard[] = [], digit = (i: number) => /\p{N}/u.test(words[i] ?? "");
  for (const m of text.matchAll(new RegExp(`${LINE.source}\\s*([^|\\n]*?)\\s*(?:\\|\\s*([^|\\n]*?)\\s*\\|?\\s*)?$`, "gm"))) {
    const from = Number(m[1]) - 1, to = Number(m[2] ?? m[1]) - 1;
    if (from < 0 || to >= words.length || to < from || to - from > 3) continue;
    if (Array.from({ length: to - from + 3 }, (_, k) => from - 1 + k).some(digit)) continue;
    const span = words.slice(from, to + 1);
    if (news ? !span.some((w) => /\p{Script=Latin}/u.test(w)) : span.every((w) => EVERYDAY.has(root(w)))) continue;
    const easy = m[4], roman = m[5] ?? "", heard = said(words, from, to);
    if (m[3] && plain(m[3]) !== plain(heard)) continue;
    const good = own.test(easy) && easy.length <= 60 && !/\p{N}/u.test(easy) && plain(easy) !== plain(heard) && /\p{Script=Latin}/u.test(roman);
    out.push({ from, to, said: heard, ...(good ? { easy: { text: easy.normalize("NFC"), roman } } : {}), by: "ai" });
  }
  return out;
}

/** Our list first, then what the model adds where the list is silent. In the order said. */
export function merge(first: Hard[], more: Hard[]) {
  const out = [...first];
  for (const h of more) if (!out.some((o) => h.from <= o.to && o.from <= h.to)) out.push(h);
  return out.sort((a, b) => a.from - b.from);
}

/** Each hard word once, however often it was said. */
export const once = (hard: Hard[]) => hard.filter((h, i) => hard.findIndex((x) => plain(x.said) === plain(h.said)) === i);

/** Reads a model's "1 Y" lines. A number it left out has no verdict. */
export const verdicts = (text: string) => new Map([...text.matchAll(/^\W*(\d+)\W+([YN])\b/gm)].map((m) => [Number(m[1]) - 1, m[2] === "Y"]));

const numbers = (text: string) => [...text.matchAll(/\p{Nd}+(?:[.,/]\p{Nd}+)*/gu)].map((m) => m[0].replace(/,/g, "").replace(/\p{Nd}/gu, (d) => { let c = d.codePointAt(0)!, n = 0; while (/\p{Nd}/u.test(String.fromCodePoint(--c)) && n < 9) n++; return String(n); }));
/** Amounts, doses and dates of the first try that a later one no longer says. Leaving them out makes a message shorter, not clearer. */
export const lost = (first: string, now: string) => { const has = new Set(numbers(now)); return [...new Set(numbers(first))].filter((n) => !has.has(n)); };
/** Every number in a text, in plain digits. */
export const count = numbers;
export { split };
