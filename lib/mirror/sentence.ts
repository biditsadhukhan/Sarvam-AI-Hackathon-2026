import type { Language } from "@/lib/game/languages";
import { bare, excerpt, stem, type Word } from "./read";

/** The sentence with the most different words to swap; of two such, the one with fewer borrowed words left in it. Null when there is nothing to swap. */
export function richest(words: Word[], max = 30): Word[] | null {
  const all: Word[][] = [[]];
  for (const w of words) { all.at(-1)!.push(w); if (/[।.?!]$/.test(w.text)) all.push([]); }
  let best: Word[] | null = null, most = 0;
  for (const s of all.map((x) => excerpt(x, max))) {
    const swaps = new Set(s.flatMap((w) => (w.swap ? [w.swap.text] : []))).size;
    const score = swaps && swaps - s.filter((w) => w.kind === "loan" && !w.swap).length / 100;
    if (score > most) { most = score; best = s; }
  }
  return best;
}

/** Puts an ending on a Bengali word: কার্যালয় + এ is কার্যালয়ে, সভা + এ is সভায়, বন্ধু + এর is বন্ধুর. */
function attach(word: string, ending: string) {
  const vowel = /[\u09be-\u09cc\u0985-\u0994]$/.test(word);
  if (ending === "এ") return word + (!vowel ? "ে" : /া$/.test(word) ? "য়" : "তে").normalize("NFC");
  if (ending === "এর") return word + (vowel ? "র" : "ের");
  return word + ending;
}
/** The plain way to put the words in, for when a smoother sentence cannot be had. */
export const swapped = (words: Word[], language: Language) => words.map((w) => {
  if (!w.swap) return w.text;
  const core = bare(w.text), ending = core.startsWith(stem(w.text) + "-") ? core.slice(stem(w.text).length + 1) : "";
  return w.text.replace(core, language === "bn" ? attach(w.swap.text, ending) : w.swap.text + ending);
}).join(" ");

/** The part of a word that stays when it takes an ending: అలస్యం, అలస్యానికి. */
const core = (word: string) => word.replace(/(ம்|[\u093e\u0acb\u0bc1\u0bcd\u0c02\u0c41\u0c4d\u0cc1\u0ccd\u0d02\u0d41\u0d4d])$/, "");

/** Whether a rewritten sentence still says what was said: every new word is in it, nearly every other word is unchanged, and little was added. */
export function holds(words: Word[], text: string) {
  const now = text.split(/\s+/).map(bare).filter(Boolean), rest = words.filter((w) => !w.swap).map((w) => bare(w.text));
  const same = rest.filter((w) => now.includes(w)).length;
  const long = rest.length + words.reduce((n, w) => n + (w.swap ? w.swap.text.split(" ").length : 0), 0);
  return !/\n/.test(text) && words.every((w) => !w.swap || text.includes(core(w.swap.text))) && same >= rest.length - Math.max(1, Math.floor(rest.length / 5)) && Math.abs(now.length - long) <= 2;
}
