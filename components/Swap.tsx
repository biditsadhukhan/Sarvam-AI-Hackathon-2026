"use client";
import type { Mood } from "./Listener";

/** A hard word to touch: it turns into the everyday word, and back. The same everywhere in the app. */
export function Swap({ said, easy, turned, onTurn }: { said: string; easy: string; turned: boolean; onTurn: () => void }) {
  return <button type="button" className="swap" aria-pressed={turned} onClick={onTurn}><mark key={String(turned)} className={turned ? "easy" : undefined}>{turned ? easy : said}</mark></button>;
}
/** One word more or less in the list of turned ones. */
export const turn = (turned: readonly number[], i: number) => (turned.includes(i) ? turned.filter((x) => x !== i) : [...turned, i]);
/** How the listener looks when so many of the hard words have been turned. */
export const moodAt = (turned: number, all: number): Mood => (turned >= all ? "glad" : turned ? "listening" : "puzzled");
