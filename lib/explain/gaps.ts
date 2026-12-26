import { once, type Hard, type Listener } from "./find";
import type { Topic } from "./topics";

/** One thing the listener did not get: a word they do not know, or a point that was never said. */
export type Gap = { word: string; /** What it means, where a safe explanation is known. */ means?: string } | { point: number };
/** How an answer went: understood, not understood, or the opposite of what the listener has to know. */
export const VERDICTS = ["clear", "unclear", "wrong"] as const;
export type Verdict = (typeof VERDICTS)[number];
/** A real listener asks two or three things and then gives up. */
export const MOST_QUESTIONS = 3;

/** Radio listeners cannot answer. */
export const talks = (listener: Listener) => listener !== "news";

/** Words of our own list are hard for sure, so they come first; a word nobody has an easy one for comes last. */
const rank = (h: Hard) => (!h.easy ? 2 : h.by === "ai" ? 1 : 0);
/** What the listener asks about: a word first, then what was left out. */
export function gaps({ hard, points }: { hard: Hard[]; points: boolean[] | null }): Gap[] {
  const words: Gap[] = once(hard).sort((a, b) => rank(a) - rank(b)).map((h) => ({ word: h.said, ...(h.easy && { means: h.easy.text }) }));
  const missed: Gap[] = (points ?? []).flatMap((said, point) => (said ? [] : [{ point }]));
  return [...words.slice(0, 1), ...missed.slice(0, 2), ...words.slice(1)].slice(0, MOST_QUESTIONS);
}

/** What the listener knows at the end: every point that was said at first or came across later. */
export const took = (topic: Topic, points: boolean[], cleared: Gap[]) => topic.points.map((_, i) => points[i] || cleared.some((g) => "point" in g && g.point === i));

const line = (text: string, letters: string) => text.match(new RegExp(`^\\W*${letters}\\W*:[ \\t]*(.+)$`, "m"))?.[1].replace(/["“”*]/g, "").replace(/\s+/g, " ").trim() ?? "";
/** A line in English, for whoever does not read the language. */
const gloss = (text: string, letters: string) => { const s = line(text, letters); return /\p{Script=Latin}{2}/u.test(s) && s.length <= 300 ? s : null; };
/**
 * In the language's own letters only: a Hindi word once turned up inside a Kannada answer. An English word may be repeated from what was said,
 * but not brought in, as "meanings" was into a Malayalam one.
 */
const own = (text: string, letters: string, heard: string) => text.length > 1 && text.length <= 240 && new RegExp(`[${letters}]`).test(text) && new RegExp(`^(?:[${letters}\\u0964\\u0965]|[^\\p{L}\\p{M}]|\\p{Script=Latin}|[\\u200c\\u200d])+$`, "u").test(text)
  && (text.match(/\p{Script=Latin}+/gu) ?? []).every((w) => w === "BP" || heard.toLowerCase().includes(w.toLowerCase()));
export type Asked = { say: string; english: string | null; help: string | null; helpEnglish: string | null };
/** The question, and an answer that could be given. An answer with a number in it is left out: a model must not make up a dose or a date. */
export function readQuestion(text: string, letters: string, heard = ""): Asked | null {
  const say = line(text, "Q"), help = line(text, "A"), fine = own(help, letters, heard) && !/\p{N}/u.test(help);
  return own(say, letters, heard) ? { say, english: gloss(text, "QE"), help: fine ? help : null, helpEnglish: fine ? gloss(text, "AE") : null } : null;
}
/** Without a clear verdict there is none: a guess here would teach the wrong thing. */
export function readReply(text: string, letters: string, heard = ""): { verdict: Verdict; say: string; english: string | null; heardEnglish: string | null } | null {
  const v = line(text, "V").match(/^([YNW])\b/)?.[1], say = line(text, "R");
  return v && own(say, letters, heard) ? { verdict: VERDICTS["YNW".indexOf(v)], say, english: gloss(text, "RE"), heardEnglish: gloss(text, "HE") } : null;
}
