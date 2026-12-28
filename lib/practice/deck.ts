import { entries, type By, type Easy, type Hard, type Listener } from "@/lib/explain/find";
import type { Language } from "@/lib/game/languages";

/**
 * What someone is learning: the hard words they said, each with an easier one, and how many hard words each first try had. A word comes back
 * after a longer and longer time, and starts again when it is missed or said again. It is all kept in the browser and never sent anywhere.
 */
export type Card = { language: Language; hard: string; easy: Easy; by: By; /** How often in a row it was known. */ box: number; /** The day it comes back, yyyy-mm-dd. */ due: string };
/** The first try at explaining something: the number that should go down. */
export type First = { language: Language; listener: Listener; /** Empty when it was about something else. */ topic: string; day: string; hard: number };
/** How much of a lesson the listener could say back: the first time, and the best time. */
export type Took = { language: Language; listener: Listener; topic: string; /** How many points there are. */ of: number; first: number; best: number; /** How many hard words the first time had. Missing in what was kept before this was counted. */ hard?: number; day: string };
export type Deck = { cards: Card[]; firsts: First[]; /** The days on which words were practised. */ days: string[]; took: Took[] };
export const EMPTY: Deck = { cards: [], firsts: [], days: [], took: [] };

/** Days until a word comes back, by how often in a row it was known. */
const GAPS = [0, 1, 3, 7, 21, 60], MOST_CARDS = 300, MOST_FIRSTS = 60, ROUND = 8;
export const after = (day: string, days: number) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const key = (c: { language: Language; hard: string }) => `${c.language} ${c.hard.toLowerCase()}`;
const swap = (deck: Deck, cards: Card[]): Deck => { const now = new Set(cards.map(key)); return { ...deck, cards: [...deck.cards.filter((c) => !now.has(key(c))), ...cards].slice(-MOST_CARDS) }; };

/** Keeps the hard words of a first try. One that was known before was not known after all, so it starts again. A word nobody has an easier one for cannot be practised. */
export const keep = (deck: Deck, hard: Hard[], language: Language, day: string) =>
  swap(deck, hard.flatMap((h) => (h.easy ? [{ language, hard: h.said, easy: h.easy, by: h.by, box: 0, due: day }] : [])));
export const addFirst = (deck: Deck, first: First): Deck => ({ ...deck, firsts: [...deck.firsts, first].slice(-MOST_FIRSTS) });

/** After a talk. The first time stays as it was, so that it can be compared with the best. */
export function understood(deck: Deck, now: Omit<Took, "first" | "best">, n: number): Deck {
  const had = result(deck, now.language, now.listener, now.topic);
  const { hard: counted, ...rest } = now, hard = had ? had.hard : counted;
  return { ...deck, took: [...deck.took.filter((x) => x !== had), { ...rest, ...(hard !== undefined && { hard }), first: had?.first ?? n, best: Math.max(had?.best ?? 0, n) }] };
}
export const result = (deck: Deck, language: Language, listener: Listener, topic: string) => deck.took.find((x) => x.language === language && x.listener === listener && x.topic === topic);
export const learned = (took?: Took) => !!took && took.best >= took.of;

/** After an answer. A word that was missed comes back the same day. */
export function answered(deck: Deck, card: Card, knew: boolean, day: string): Deck {
  const box = knew ? Math.min(card.box + 1, GAPS.length - 1) : 0;
  return { ...swap(deck, [{ ...card, box, due: after(day, GAPS[box]) }]), days: deck.days.includes(day) ? deck.days : [...deck.days, day].slice(-400) };
}
const of = (deck: Deck, language: Language) => deck.cards.filter((c) => c.language === language);
export const due = (deck: Deck, language: Language, day: string) => of(deck, language).filter((c) => c.due <= day).sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box).slice(0, ROUND);
/** Known on two different days in a row, which one good guess is not. */
export const known = (deck: Deck, language: Language) => of(deck, language).filter((c) => c.box > 1).length;
export const learning = (deck: Deck, language: Language) => of(deck, language).length;
/** The day the next word comes back, when none is due. */
export const nextDay = (deck: Deck, language: Language, day: string) => of(deck, language).map((c) => c.due).filter((d) => d > day).sort()[0];
export const firsts = (deck: Deck, language: Language) => deck.firsts.filter((f) => f.language === language).slice(-8);

/** Words to begin with for someone who has none yet, where we have a list. Only short ones, which are easy to say. */
export const starters = (language: Language, day: string): Card[] => entries(language).filter((e) => e.easy.text.split(" ").length <= 2).slice(0, 5)
  .map((e) => ({ language, hard: e.hard[0], easy: e.easy, by: e.reviewer ? "person" : "list", box: 0, due: day }));

/** A meaning of many words can be said in many ways, so only a short one is checked by ear. "খাওয়া বা নেওয়া" and "खाना या लेना" are two answers. */
const OR = / (?:या|বা|किंवा|లేదా|அல்லது|કે|ಅಥವಾ|അല്ലെങ്കിൽ|କିମ୍ବା|ਜਾਂ) /u;
export const forms = (easy: Easy) => [...new Set([easy.text, ...easy.text.split(OR)].map((x) => x.trim()).filter(Boolean))].slice(0, 5);
export const sayable = (easy: Easy) => easy.text.split(" ").length <= 4;

/** What the browser kept, without anything that is not what we wrote. */
export function parse(text: string | null): Deck {
  try {
    const x = JSON.parse(text ?? "") as Partial<Deck>;
    const list = <V>(v: unknown, good: (i: V) => unknown) => (Array.isArray(v) ? (v as V[]).filter((i) => i && good(i)) : []);
    return { cards: list<Card>(x.cards, (c) => typeof c.hard === "string" && typeof c.easy?.text === "string" && typeof c.due === "string" && c.box >= 0), firsts: list<First>(x.firsts, (f) => typeof f.day === "string" && f.hard >= 0), days: list<string>(x.days, (d) => typeof d === "string"),
      took: list<Took>(x.took, (r) => typeof r.topic === "string" && r.of > 0 && r.first >= 0 && r.best >= r.first) };
  } catch { return EMPTY; }
}
