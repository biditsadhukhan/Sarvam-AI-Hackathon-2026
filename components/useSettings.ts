"use client";
import { useMemo, useSyncExternalStore } from "react";
import { isLanguage, isScreens, LANGUAGE_LIST, LANGUAGES, nameIn, type Language, type Screens } from "@/lib/game/languages";
import { fill, loadMessages, type Messages, type T } from "@/lib/messages";

// The keys keep the app's first name, so that nobody loses what their browser has saved.
const SCREENS = "borno-khata-screens", OLD_ENGLISH = "borno-khata-en", LANGUAGE = "borno-khata-language";
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch {} };

/** `choosing` shows the page with both languages. */
type Settings = { screens: Screens; language: Language; messages: Messages; choosing: boolean };
let now: Settings | null = null;
const listeners = new Set<() => void>();
const set = (next: Settings) => { now = next; document.documentElement.lang = next.screens === "en" ? "en" : LANGUAGES[next.screens].tag; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Reads what this browser remembers. The screens are in English until someone picks another language. */
export async function begin() {
  if (now) return;
  const saved = read(SCREENS), language = read(LANGUAGE);
  const screens = isScreens(saved) ? saved : read(OLD_ENGLISH) === "0" ? "bn" : "en";
  // Nobody is asked first. An Indian language among the browser's own is a good guess, and it is one tap to change.
  const guess = LANGUAGE_LIST.find((l) => (navigator.languages ?? []).some((x) => x.split("-")[0] === LANGUAGES[l].tag)) ?? "hi";
  let messages: Messages | null = null;
  try { messages = await loadMessages(screens); } catch {} // no connection: English still works
  if (!now) set({ screens: messages ? screens : "en", language: isLanguage(language) ? language : guess, messages: messages ?? {}, choosing: false });
}
export const choose = () => { if (now) set({ ...now, choosing: true }); };
export const keep = () => { if (now) set({ ...now, choosing: false }); };
export async function pick(language: Language, screens: Screens) {
  const messages = await loadMessages(screens);
  write(LANGUAGE, language); write(SCREENS, screens);
  set({ screens, language, messages, choosing: false });
}

/** Null until the browser's settings are read. FirstRun waits for them, so everything inside it has them. */
export const useSaved = () => useSyncExternalStore(subscribe, () => now, () => null);

/** The language of the screens and the language being learned, shared by every page. */
export function useSettings() {
  const { screens, language, messages } = useSaved()!;
  return useMemo(() => {
    const own = { language: nameIn(screens, language) };
    const tag = screens === "en" ? "en-IN" : `${LANGUAGES[screens].tag}-IN`;
    const t: T = (text, parts) => fill(messages[text] ?? text, { ...own, ...parts });
    return { screens, language, t, num: (n: number) => n.toLocaleString(tag), days: (n: number) => n.toLocaleString(tag, { style: "unit", unit: "day", unitDisplay: "long" }), date: (d: Date) => d.toLocaleDateString(tag, { day: "numeric", month: "short" }) };
  }, [screens, language, messages]);
}
