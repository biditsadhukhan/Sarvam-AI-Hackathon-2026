"use client";
import { useEffect, useState } from "react";
import { EMPTY, parse, type Deck } from "@/lib/practice/deck";

const KEY = "akshara-practice";
const read = () => { try { return parse(localStorage.getItem(KEY)); } catch { return EMPTY; } };
/** Changes what is kept, starting from the newest: another tab may have written to it. */
export function change(how: (deck: Deck) => Deck): Deck {
  const next = how(read());
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} // storage is full or blocked: this visit still works
  return next;
}
export const forget = () => { try { localStorage.removeItem(KEY); } catch {} return EMPTY; };
/** Null until the browser's copy is read. */
export function useDeck() {
  const [deck, setDeck] = useState<Deck | null>(null);
  useEffect(() => { setDeck(read()); }, []);
  return [deck, setDeck] as const;
}
