import type { Text } from "@/lib/messages";
import { bare, stem, type Word } from "@/lib/mirror/read";

/** Silly things to say in half a minute. The ids are kept with the scores, so they must not change. */
export const TASKS = [
  { id: "tomato", text: "The vegetable seller wants a fortune for tomatoes. Bargain!" },
  { id: "internet", text: "Explain to your grandmother what the internet is." },
  { id: "late", text: "It is midnight and your mother is at the door. Explain yourself." },
  { id: "goat", text: "A goat ate your homework. Convince the teacher." },
  { id: "cooking", text: "Your neighbour's cooking is terrible. Praise it politely." },
  { id: "cricket", text: "Two ants are fighting over one grain of sugar. Give live commentary." },
] as const satisfies readonly { id: string; text: Text }[];
export const task = (id: unknown) => TASKS.find((x) => x.id === id);

/** How many different words earn the full score. Half a minute of ordinary speech has 40 or more. */
export const ENOUGH = 25;
/**
 * Only an English word that has a word of the language in its place costs anything. Nobody can avoid "bus", and a grandmother says দোকান and रोज़
 * as well, though they came from Persian. Names, numbers and words that the models could not place are left out.
 */
export const costs = (w: Word) => w.kind === "loan" && w.from === "en" && !!w.swap;
export function score(words: Word[]) {
  const native = words.filter((w) => w.kind === "native" || (w.kind === "loan" && w.from !== "en")), missed = words.filter(costs);
  const different = new Set([...native, ...missed].map((w) => (w.kind === "native" ? bare : stem)(w.text).toLowerCase())).size;
  const pure = native.length + missed.length ? native.length / (native.length + missed.length) : 0;
  return { score: Math.round(100 * pure ** 2 * Math.min(1, different / ENOUGH)), native: native.length, missed: missed.length, short: different < ENOUGH };
}

const VERDICTS: [number, Text][] = [
  [90, "Your grandmother is wiping away a proud tear."],
  [75, "The village elders nod slowly. They are impressed."],
  [55, "Half {language}, half airport announcement."],
  [30, "Your grandmother is asking who this foreigner is."],
  [0, "Even the parrot speaks more {language} than this."],
];
export const verdict = (n: number): Text => VERDICTS.find(([from]) => n >= from)![1];
export const VERDICT_TEXTS = VERDICTS.map(([, x]) => x);
