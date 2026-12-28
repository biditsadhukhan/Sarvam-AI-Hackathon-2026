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

/** What a link holds, or null when it is cut off or not one of ours. */
export function open(hash: string): { told: Told } | { back: Back } | null {
  try {
    const parts = hash.replace(/^#/, "").split("."), body = parts.pop()!, [language, listener, id, said, got] = parts;
    if (parts.length < 4 || parts.length > 5 || !isLanguage(language) || !/^\d+$/.test(said) || (got !== undefined && !/^\d+$/.test(got))) return null;
    const lesson = LESSONS.find((l) => l.listener === listener && l.topic.id === id);
    if (!lesson) return null;
    const bytes = [...atob(body.replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0)), [a, b] = sum(parts.join("."), bytes.slice(2));
    if (bytes[0] !== a || bytes[1] !== b) return null;
    const [text, english] = unpack(bytes.slice(2), language).split("\n"), of = lesson.topic.points.length;
    if (!text.trim() || text.length > LONGEST) return null;
    const told: Told = { language, listener: lesson.listener, topic: lesson.topic, said: unbits(Number(said), of), text };
    return got === undefined ? { told } : { back: { ...told, got: unbits(Number(got), of), english: english || null } };
  } catch { return null; }
}
