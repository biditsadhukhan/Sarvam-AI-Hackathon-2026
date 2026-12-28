import { LANGUAGES, isLanguage, type Language } from "@/lib/game/languages";
import { LONGEST } from "@/lib/message/text";
import type { Listener } from "./find";
import { LESSONS, type Topic } from "./topics";

/**
 * A message for a real person, and their answer, are carried by the link itself, after the #. Browsers never send that part to a server, so nothing has to be stored
 * and nobody but the two of them has it. An Indian letter takes three bytes in UTF-8 and then four in a link; here it takes one, so that the link stays short.
 */
export type Told = { language: Language; listener: Exclude<Listener, "news">; topic: Topic; /** Which points the speaker had said. */ said: boolean[]; text: string };
/** `got`: which points came across. */
export type Back = Told & { got: boolean[]; english: string | null };
/** What the agent is to explain in someone's place: every point is a sentence that the sender has read and approved. `back`: their number on WhatsApp, for the answer. */
export type Ask = { language: Language; listener: Told["listener"]; from: string; back: string | null; points: string[] };
/** How it went. `first`: what came across the first time, `got`: at the end. `said`: their own words. `asked`: a question the agent did not answer. */
export type Done = Ask & { first: boolean[]; got: boolean[]; said: string; asked: string | null; english: string | null };
export const MOST_POINTS = 8, LONGEST_NAME = 40;
/** A WhatsApp number as the link and wa.me want it: digits only, with 91 before an Indian mobile number. Null when it is not a number. */
export function phone(text: string): string | null {
  const n = text.replace(/[\s()+-]/g, "").replace(/^0+/, "");
  if (/^[6-9]\d{9}$/.test(n)) return `91${n}`;
  return /^[1-9]\d{9,14}$/.test(n) ? n : null;
}
/** One line, as it can stand in a link. */
export const flat = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();

/** Whether there is anything to judge. Asked about "????", the model once said that two points had come across. Someone may type their language in English letters, so any letters count. */
export const words = (text: string) => /\p{L}[\p{L}\p{M}]/u.test(text);

const ESCAPE = 1; // the next two bytes are a letter from outside the language's own block, such as ।
const start = (language: Language) => parseInt(LANGUAGES[language].letters.slice(2, 6), 16);
function pack(text: string, language: Language): number[] {
  const from = start(language), out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c > ESCAPE && c < 128) out.push(c); else if (c >= from && c < from + 128) out.push(128 + c - from); else out.push(ESCAPE, c >> 8, c & 255);
  }
  return out;
}
function unpack(bytes: number[], language: Language): string {
  const from = start(language);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === ESCAPE) { out += String.fromCharCode((bytes[i + 1] << 8) | bytes[i + 2]); i += 2; } else out += String.fromCharCode(b < 128 ? b : from + b - 128);
  }
  return out;
}
/** Chat apps and people cut long links off. Two bytes tell a whole link from a cut one. */
const sum = (head: string, body: number[]) => { let n = 7; for (const c of [...head].map((x) => x.charCodeAt(0)).concat(body)) n = (n * 31 + c) % 65521; return [n >> 8, n & 255]; };
const bits = (all: boolean[]) => all.reduce((n, x, i) => n + (x ? 1 << i : 0), 0);
const unbits = (n: number, of: number) => Array.from({ length: of }, (_, i) => !!(n & (1 << i)));

function seal(head: string, text: string, language: Language) {
  const body = pack(text.normalize("NFC"), language);
  return `${head}.${btoa(String.fromCharCode(...sum(head, body), ...body)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}
const headOf = (x: Told) => [x.language, x.listener, x.topic.id, bits(x.said)].join(".");
export const toldLink = (x: Told) => seal(headOf(x), x.text, x.language);
export const backLink = (x: Back) => seal(`${headOf(x)}.${bits(x.got)}`, x.english ? `${x.text}\n${x.english}` : x.text, x.language);

const asks = (x: Ask) => [x.from, x.back ?? "", ...x.points].map(flat);
export const askLink = (x: Ask) => seal(["ask", x.language, x.listener].join("."), asks(x).join("\n"), x.language);
export const doneLink = (x: Done) => seal(["done", x.language, x.listener, bits(x.first), bits(x.got)].join("."), [x.said, x.asked ?? "", x.english ?? ""].map(flat).concat(asks(x)).join("\n"), x.language);

/** The text inside a link, or null when a part of it is missing. */
function unseal(parts: string[], body: string, language: Language) {
  const bytes = [...atob(body.replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0)), [a, b] = sum(parts.join("."), bytes.slice(2));
  return bytes[0] === a && bytes[1] === b ? unpack(bytes.slice(2), language) : null;
}
/** Whether the agent can be given this. Links can be made by anyone, so what comes out of one is checked like any other input. */
export const canAsk = ({ from, back, points }: Pick<Ask, "from" | "back" | "points">) => words(from) && from.length <= LONGEST_NAME && (back === null || phone(back) === back) && points.length > 0 && points.length <= MOST_POINTS && points.every(words) && points.join(" ").length <= LONGEST;
const PEOPLE = [...new Set(LESSONS.map((l) => l.listener))];
function readAsk([language, listener]: string[], [from, back, ...points]: string[]): Ask | null {
  const ask = { language: language as Language, listener: listener as Ask["listener"], from, back: back || null, points };
  return PEOPLE.includes(ask.listener) && canAsk(ask) ? ask : null;
}
/** What a link holds, or null when it is cut off or not one of ours. */
export function open(hash: string): { told: Told } | { back: Back } | { ask: Ask } | { done: Done } | null {
  try {
    const parts = hash.replace(/^#/, "").split("."), body = parts.pop()!;
    if (parts[0] === "ask" || parts[0] === "done") {
      const [kind, language, listener, first, got] = parts;
      if (parts.length !== (kind === "ask" ? 3 : 5) || !isLanguage(language)) return null;
      const lines = unseal(parts, body, language)?.split("\n");
      if (!lines) return null;
      if (kind === "ask") { const ask = readAsk([language, listener], lines); return ask && { ask }; }
      const [said, asked, english, ...rest] = lines, ask = readAsk([language, listener], rest), n = ask?.points.length ?? 0;
      return ask && [first, got].every((x) => /^\d+$/.test(x) && Number(x) < 1 << n) && said.length <= LONGEST ? { done: { ...ask, first: unbits(Number(first), n), got: unbits(Number(got), n), said, asked: asked || null, english: english || null } } : null;
    }
    const [language, listener, id, said, got] = parts;
    if (parts.length < 4 || parts.length > 5 || !isLanguage(language) || !/^\d+$/.test(said) || (got !== undefined && !/^\d+$/.test(got))) return null;
    const lesson = LESSONS.find((l) => l.listener === listener && l.topic.id === id);
    if (!lesson) return null;
    const [text, english] = unseal(parts, body, language)?.split("\n") ?? [""], of = lesson.topic.points.length;
    if (!text.trim() || text.length > LONGEST) return null;
    const told: Told = { language, listener: lesson.listener, topic: lesson.topic, said: unbits(Number(said), of), text };
    return got === undefined ? { told } : { back: { ...told, got: unbits(Number(got), of), english: english || null } };
  } catch { return null; }
}
