import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";

/** How often one point is explained again. After that a person has to do it: a voice that never gives up helps nobody. */
export const TRIES = 2;
/** What the agent knows about the one it is talking to. Everything a turn needs is in here, so that it works the same on a page and in a chat. */
export type Course = { /** What came across before anything was explained again. Null until they have spoken. */ first: boolean[] | null; got: boolean[]; tries: number[]; /** Which point is being talked about, or null when it is all of them. */ at: number | null; said: string[]; asked: string | null };
export const begin = (points: number): Course => ({ first: null, got: Array(points).fill(false), tries: Array(points).fill(0), at: null, said: [], asked: null });

/** What was made of one answer. */
export type Heard = { said: string; got: boolean[]; asked: string | null };
/** A point that came across once stays: nobody has to say everything twice. */
export function after(c: Course, h: Heard): Course {
  const got = c.got.map((x, i) => x || h.got[i]), open = got.findIndex((x, i) => !x && c.tries[i] < TRIES);
  // It stays with the point it is at until that is clear or was tried often enough, and only then goes on to the next one.
  const at = c.at !== null && !got[c.at] && c.tries[c.at] < TRIES ? c.at : open < 0 ? null : open;
  return { first: c.first ?? got, got, at, tries: c.tries.map((n, i) => (i === at ? n + 1 : n)), said: [...c.said, h.said], asked: h.asked ?? c.asked };
}
/** Nothing is left that the agent could still do. */
export const over = (c: Course) => c.first !== null && c.at === null;

/** One thing the agent says: a fixed text, or a sentence of the sender's. Nothing else ever comes out of its mouth. */
export type Line = { text: Text } | { point: string };
const HELLO: Text = "Hello. I am a computer voice, not a person. {from} asked me to explain something to you.";
const ASK: Text = "Now tell me in your own words: what did you understand?";
export const LINES = {
  hello: HELLO, ask: ASK,
  part: "Thank you. Let us go over one part once more.", next: "Good, that part is clear. Here is one more.", again: "Let us try that part once more, slowly.", tell: "Now tell me that part in your own words.",
  question: "I cannot answer your question. I will write it down, so that you can send it back.",
  all: "Very good, you understood everything. Now send your answer back.", rest: "Thank you for listening. Please ask them about the part that is not clear yet. Now send your answer back.",
  quiet: "I could not hear you. Please say it once more.",
} as const satisfies Record<string, Text>;
export const opening = (points: string[]): Line[] => [{ text: LINES.hello }, ...points.map((point) => ({ point })), { text: LINES.ask }];
/** What it says to an answer. `slow`: the second time round. */
export function reply(before: Course, now: Course, points: string[]): { lines: Line[]; slow: boolean } {
  const question: Line[] = now.asked && now.asked !== before.asked ? [{ text: LINES.question }] : [];
  if (now.at === null) return { lines: [...question, { text: now.got.every(Boolean) ? LINES.all : LINES.rest }], slow: false };
  const slow = now.tries[now.at] > 1, clear = before.at !== null && now.got[before.at];
  return { lines: [...question, { text: slow ? LINES.again : clear ? LINES.next : LINES.part }, { point: points[now.at] }, { text: LINES.tell }], slow };
}
/** Several answers one after the other. What was heard or typed often has no full stop, and then two answers would read as one. */
export const inOne = (said: string[], language?: Language) => said.filter(Boolean).map((x) => (/[.।॥?!…]$/.test(x) ? x : x + (language && ["hi", "bn", "od", "pa"].includes(language) ? "।" : "."))).join(" ");
