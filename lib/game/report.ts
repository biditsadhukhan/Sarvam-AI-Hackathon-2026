import { is, tokens, type Form, type Item } from "./judge";

export const TALK_LIMIT_MS = 29_000; // Sarvam takes 30 seconds at most
export const UPLOAD_LIMIT_S = 180;

export type Report = {
  transcript: string;
  words: number;
  /** Borrowed words in the word bank, with what else to say. */
  known: { id: string; said: string; native: Form[]; times: number }[];
  /** Other English words, which the bank has no Bengali word for yet. */
  other: { said: string; times: number }[];
};

function add<T extends { times: number }>(list: T[], entry: T, same: (x: T) => boolean) {
  const had = list.find(same);
  if (had) had.times += entry.times; else list.push({ ...entry });
}

/** Counts the borrowed words in free speech. Saaras writes English in Latin script; the bank also catches forms like চেয়ার. */
export function report(items: Item[], transcript: string): Report {
  const heard = tokens(transcript).filter((w) => !/^\p{N}+$/u.test(w));
  const out: Report = { transcript, words: heard.length, known: [], other: [] };
  for (let i = 0; i < heard.length;) {
    let step = 0;
    for (let n = Math.min(3, heard.length - i); n > 0 && !step; n--) {
      const said = heard.slice(i, i + n).join("");
      const has = (forms: string[]) => forms.some((f) => is(said, tokens(f).join("")));
      if (items.some((x) => has(x.native.map((f) => f.text)))) step = n; // so the ফোন in "মুঠো ফোন" is not caught
      else {
        const item = items.find((x) => has(x.borrowed));
        if (!item) continue;
        add(out.known, { id: item.id, said: heard.slice(i, i + n).join(" "), native: item.native, times: n }, (x) => x.id === item.id);
        step = n;
      }
    }
    if (!step && /\p{Script=Latin}/u.test(heard[i])) add(out.other, { said: heard[i], times: 1 }, (x) => x.said === heard[i]);
    i += step || 1;
  }
  return out;
}

/** Joins the reports on the pieces of one recording, in order. */
export function join(parts: Report[]): Report {
  const out: Report = { transcript: parts.map((p) => p.transcript).filter(Boolean).join(" "), words: 0, known: [], other: [] };
  for (const p of parts) {
    out.words += p.words;
    for (const k of p.known) add(out.known, k, (x) => x.id === k.id);
    for (const o of p.other) add(out.other, o, (x) => x.said === o.said);
  }
  return out;
}

/** 100 × (1 − borrowed ÷ all words), or null when 10 words or fewer make it meaningless. */
export function purity(r: Report) {
  if (r.words <= 10) return null;
  const borrowed = [...r.known, ...r.other].reduce((n, x) => n + x.times, 0);
  return Math.round(100 * (1 - borrowed / r.words));
}
