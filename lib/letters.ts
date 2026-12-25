import data from "@/data/letters.json";
import { stems } from "@/lib/game/endings";
import { LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";

/** The rules of the letter lessons. Unicode lays every script here out the same way, so one set of rules, by place in the script, serves them all. */
export const nfc = (s: string) => s.normalize("NFC");
const place = (c?: string) => (c?.codePointAt(0) ?? 0) % 0x80;
const isVowel = (letter: string) => place(letter) >= 0x05 && place(letter) <= 0x14;

export type Starter = { letter: string; words: string[]; rhyme: string };
type Abc = { letters: string[]; starters: Starter[]; example: string; reviewed: boolean; examples: string[] };
export const ABC = Object.fromEntries(LANGUAGE_LIST.map((l) => {
  const { letters, starters, example, reviewer } = data[l];
  const ready = starters.map((s) => ({ letter: nfc(s.letter), words: s.words.map(nfc), rhyme: nfc(s.rhyme) }));
  return [l, { letters: letters.map(nfc), starters: ready, example, reviewed: !!reviewer, examples: ready.find((s) => !isVowel(s.letter))!.words }];
})) as Record<Language, Abc>;

const start = (l: Language) => parseInt(LANGUAGES[l].letters.slice(2, 6), 16);
/** The signs of a script that spell words: not its digits or punctuation. */
const signs = (l: Language) => { const u = (n: number) => `\\u${(start(l) + n).toString(16).padStart(4, "0")}`; return `${u(0)}-${u(0x63)}${u(0x70)}${u(0x71)}${u(0x7a)}-${u(0x7f)}`; };
const SPELLED = Object.fromEntries(LANGUAGE_LIST.map((l) => [l, { whole: new RegExp(`^[${signs(l)}]+$`), between: new RegExp(`[^${signs(l)}]+`) }])) as Record<Language, { whole: RegExp; between: RegExp }>;

/** The word starts with the letter's own sound: a consonant may not carry a vowel sign, conjunct or dot. */
export function fits(letter: string, word: string, language: Language) {
  const w = nfc(word), next = place(w[1]);
  return ABC[language].letters.includes(letter) && w.length > 1 && w.length <= 14 && w[0] === letter && SPELLED[language].whole.test(w) &&
    !(next === 0x3c || (next >= 0x3e && next <= 0x4d) || next === 0x57) && (isVowel(letter) || !((next >= 0x01 && next <= 0x03) || next === 0x70));
}

/** The letter and its word, the way a primer says it. */
export function phrase(word: string, language: Language) {
  if (language === "bn") return `${word[0]}-${isVowel(word[0]) ? "তে" : "এ"} ${word}`;
  return language === "hi" ? `${word[0]} से ${word}` : language === "pa" ? `${word[0]} ਤੋਂ ${word}` : `${word[0]}, ${word}`;
}

/** Letters a small child cannot tell apart by ear are never offered together in the Find game. Written in Bengali, meant for the same places in every script. */
const ALIKE = ["ইঈ", "উঊ", "অওঔঐ", "এঐ", "ঋর", "জযঝ", "শষসছ", "কখ", "গঘ", "চছ", "টঠতথ", "ডঢদধ", "পফ", "বভ", "নম", "নল", "ণন", "\u098e\u098f\u0990", "\u0992\u0993\u0994", "\u09b2\u09b3\u09b4", "\u09b0\u09b1", "\u09ac\u09b5"]
  .map((g) => [...g].map(place));
export function findChoices(letter: string, known: string[], count: number, language: Language) {
  const apart = (a: string, b: string) => a !== b && !ALIKE.some((g) => g.includes(place(a)) && g.includes(place(b)));
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const picked = [letter], { starters, letters } = ABC[language];
  for (const l of [...shuffle(known), ...shuffle(starters.map((s) => s.letter)), ...shuffle(letters)])
    if (picked.length < count && picked.every((p) => apart(p, l))) picked.push(l);
  return shuffle(picked);
}

const SKIP = new Set("আজ আজকে আর আমি আমরা আমার আবার আছে আগে আসে এক একটা একটি একটু একা এই এখন এর এসে এবং ও ওর ওকে ওই কত করে করেছে কখন কম খুব তখন তবে থেকে পর পরে বলে বলেছে বলল মত মতো যখন সব সবাই সঙ্গে সময় হয় হয়ে হয়েছে হল হলো অনেক ইচ্ছে উঠে".split(" ").map(nfc));

/** Words of the note that could stand on a page, by letter; each inner list holds forms of one spoken word. */
export function wordsInNote(note: string, language: Language) {
  const byLetter = new Map<string, string[][]>();
  const seen = new Set<string>();
  for (const token of nfc(note).split(SPELLED[language].between)) {
    if (SKIP.has(token)) continue;
    const forms = [...new Set([token, ...stems(token, language)])].filter((f) => f && !SKIP.has(f) && fits(f[0], f, language));
    if (!forms.length || forms.some((f) => seen.has(f))) continue;
    forms.forEach((f) => seen.add(f));
    byLetter.set(token[0], [...(byLetter.get(token[0]) ?? []), forms]);
  }
  return byLetter;
}
