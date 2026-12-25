import { is, tokens, type Item } from "@/lib/game/judge";
import type { Language } from "@/lib/game/languages";

/** Languages the mirror has been tried in. Another one needs its own look at `PROMPTS` in ask.ts and at `ENDS` below. */
export const MIRROR_LANGUAGES: Language[] = ["bn"];

/** `english` came from English. Older loans, like জানালা from Portuguese, count as native. `skip` is a name or a number, and `unsure` is left to the speaker. */
export type Kind = "native" | "english" | "unsure" | "skip";
export type Swap = { text: string; roman: string; /** The word comes from the reviewed word bank, not from a language model. */ bank: boolean };
export type Word = { text: string; kind: Kind; swap?: Swap };
/** Half a minute of the sound `pieces` makes, and room for the rest of the form. */
export const MAX_MIRROR = 1_000_000;
export type Label = "B" | "E" | "N" | "X";

const LATIN = /\p{Script=Latin}/u;
/** Saaras writes an ending apart after a word in Latin script: "office এ". It belongs to that word. */
const ENDS = new Set("এ এর র য় তে কে টা টার টাকে টাতে টি টির টিকে টায় রা দের গুলো গুলোর গুলোকে গুলোতে গুলি খানা".normalize("NFC").split(" "));

export const bare = (s: string) => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, "");

/** The word to talk about: "office-এ," is "office". */
export const stem = (s: string) => (LATIN.test(s) ? bare(s).replace(/-[^\p{Script=Latin}]*$/u, "") : bare(s));

/** Whether a proposed word is only the English one in other letters: hospital and হাসপাতাল (hashpatal). */
export function same(said: string, roman: string) {
  const bones = (s: string) => s.toLowerCase().replace(/ph/g, "f").replace(/[^a-z]|[aeiouyhw]/g, "").replace(/[ckq]/g, "k").replace(/z/g, "j").replace(/(.)\1/g, "$1");
  return LATIN.test(said) && bones(said).length > 1 && bones(said) === bones(roman);
}

/** The words of a transcript, with their punctuation. */
export function split(transcript: string) {
  const out: string[] = [];
  for (const raw of transcript.normalize("NFC").split(/\s+/)) {
    if (!bare(raw)) continue;
    const last = out.at(-1);
    if (last && LATIN.test(last) && /[\p{L}\p{M}]$/u.test(last) && ENDS.has(bare(raw))) out[out.length - 1] = `${last}-${raw}`;
    else out.push(raw);
  }
  return out;
}

/**
 * Settles each word from the word bank, the script Saaras chose, and two models that each labelled every word on their own.
 * They must agree; where they do not, the word is unsure. Saaras writes English in Latin script, so that counts as a vote for English.
 * Prism takes family words like দিদি for names, so in Bengali script only Gemma's word counts for a name.
 */
export function settle(words: string[], items: Item[], prism: Map<number, Label>, gemma: Map<number, Label>): Word[] {
  const out: Word[] = words.map((text, i) => {
    const word = bare(text), y = gemma.get(i), first = prism.get(i), x = first === "N" && y === "B" && !LATIN.test(word) ? "B" : first;
    if (/^[₹$]?\p{N}/u.test(word)) return { text, kind: "skip" };
    const votes = [x, y], has = (l: Label) => votes.filter((v) => v === l).length;
    if (has("N") === 2 || (has("N") && !has("E"))) return { text, kind: "skip" };
    if (LATIN.test(word)) return { text, kind: has("E") && (!has("N") || word[0] !== word[0].toUpperCase()) ? "english" : "unsure" }; // it writes names with a capital
    if (has("B") === 2) return { text, kind: "native" };
    return { text, kind: has("E") === 2 ? "english" : "unsure" };
  });
  const fits = (said: string, forms: string[]) => forms.some((f) => is(said, tokens(f).join("")));
  for (let i = 0; i < words.length;) {
    let step = 1;
    for (let n = Math.min(3, words.length - i); n > 0; n--) {
      // "office-এ" is matched without its ending: the bank's Latin forms take none.
      const said = tokens(words.slice(i, i + n).map(stem).join(" ")).join("");
      if (items.some((x) => fits(said, x.native.map((f) => f.text)))) { // so the phone in "মুঠো phone" is not caught
        for (let k = i; k < i + n; k++) out[k] = { text: words[k], kind: "native" };
        step = n; break;
      }
      const item = n === 1 && out[i].kind !== "skip" && items.find((x) => fits(said, x.borrowed));
      if (item) { out[i] = { text: words[i], kind: "english", swap: { ...item.native[0], bank: true } }; break; }
    }
    i += step;
  }
  return out;
}

export function count(words: Word[]) {
  const n = (k: Kind) => words.filter((w) => w.kind === k).length;
  const native = n("native"), english = n("english");
  /** Null when 10 words or fewer make it meaningless. Names, numbers and unsure words are left out. */
  return { native, english, unsure: n("unsure"), percent: native + english > 10 ? Math.round((100 * native) / (native + english)) : null };
}

/** Each different English word once, in the order said. */
export function english(words: Word[]) {
  const seen = new Map<string, { said: string; swap?: Swap; times: number }>();
  for (const w of words) {
    if (w.kind !== "english") continue;
    const said = stem(w.text), key = said.toLowerCase(), had = seen.get(key);
    if (had) { had.times++; had.swap ??= w.swap; } else seen.set(key, { said, swap: w.swap, times: 1 });
  }
  return [...seen.values()];
}

/** The part of a long recording to show: up to `max` words in a row, where the most words have a native one to turn into. Whole sentences when it can. */
export function excerpt(words: Word[], max = 30) {
  if (words.length <= max) return words;
  const ends = (w?: Word) => !w || /[।.?!]$/.test(w.text);
  let best = 0, most = -1;
  for (let i = 0; i + max <= words.length; i++) {
    const part = words.slice(i, i + max);
    const score = new Set(part.flatMap((w) => (w.swap ? [w.swap.text] : []))).size * 3 + part.filter((w) => w.kind === "english").length + (ends(words[i - 1]) ? 5 : 0);
    if (score > most) { most = score; best = i; }
  }
  const part = words.slice(best, best + max), last = part.findLastIndex(ends) + 1;
  return last > max * .6 ? part.slice(0, last) : part;
}
