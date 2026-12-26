import type { Easy, Entry, List } from "@/lib/explain/find";
import { isLanguage, LANGUAGES, type Language } from "@/lib/game/languages";
import { cleanName } from "@/lib/game/player";

/**
 * Checking our own word lists. A reviewer goes through them at /review, on a phone if they like, and sends the file it makes.
 * `npm run review -- file.json` puts it into data/. Nothing is ever marked as checked in any other way.
 */
export type Words = Partial<Record<Language, Entry[]>>;
/** `was` is the easier word the reviewer saw. If it has changed since, their answer is about something else and is not used. */
export type Answer = { list: List; hard: string; was: string; verdict: "right" | "changed" | "wrong"; easy?: Easy; note?: string };
export type Review = { reviewer: string; language: Language; answers: Answer[] };
export const idOf = (list: List, e: { hard: string[]; easy: Easy }) => `${list} ${e.hard[0]} ${e.easy.text}`;

const text = (x: unknown, most: number) => (typeof x === "string" ? x.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, most) : "");
/** A new easier word: in the letters of its language or as said in it ("BP"), with how to read it, and no number, so that it can never change an amount or a dose. */
export function better(x: unknown, language: Language): Easy | null {
  const e = (x ?? {}) as Partial<Easy>, out = { text: text(e.text, 120), roman: text(e.roman, 160) };
  return new RegExp(`[${LANGUAGES[language].letters}]`).test(out.text) && /\p{Script=Latin}/u.test(out.roman) && !/\p{N}/u.test(out.text + out.roman) ? out : null;
}

/** Reads a reviewer's file, or throws with what is wrong with it. */
export function readReview(file: string): Review {
  const x = JSON.parse(file) as Partial<Review>, reviewer = cleanName(x.reviewer);
  if (!reviewer) throw new Error("The file has no reviewer's name.");
  if (!isLanguage(x.language) || !Array.isArray(x.answers)) throw new Error("This is not a file from /review.");
  return { reviewer, language: x.language, answers: x.answers };
}

/** Puts the answers for one list into it. Only what was called right or was corrected gets the name; the rest is reported and stays unchecked. */
export function apply(words: Words, list: List, { reviewer, language, answers }: Review) {
  const out = structuredClone(words), done: string[] = [], left: string[] = [];
  for (const a of answers) {
    if (a?.list !== list) continue;
    const e = out[language]?.find((x) => x.hard[0] === a.hard && x.easy.text === a.was), easy = a.verdict === "changed" ? better(a.easy, language) : null;
    if (!e) left.push(`${a.hard}: not on the list as the reviewer saw it`);
    else if (a.verdict === "right" || easy) { if (easy) e.easy = easy; e.reviewer = reviewer; done.push(a.hard); }
    else left.push(a.verdict === "changed" ? `${a.hard}: the new word cannot be used` : `${a.hard}: "${a.was}" is wrong${text(a.note, 200) && `. ${text(a.note, 200)}`}`);
  }
  return { words: out, done, left };
}
/** One entry a line, as the files are kept, so that a change is easy to read in git. */
export const print = (words: Words) => `{\n${Object.entries(words).map(([l, all]) => ` ${JSON.stringify(l)}: [\n${all.map((e) => `  ${JSON.stringify(e)}`).join(",\n")}\n ]`).join(",\n")}\n}\n`;
