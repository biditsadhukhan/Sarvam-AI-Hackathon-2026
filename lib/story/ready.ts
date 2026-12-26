import data from "@/data/stories.json";
import { ABC, nfc } from "@/lib/letters";
import type { Language } from "@/lib/game/languages";
import { ending, type Part } from "./parts";

/** A story and, for the ready ones, where each line's recording is. */
export type Story = { letter: string; words: readonly string[]; parts: Part[]; files?: string[] };

/** The ready stories of a language, with the letter's two words from data/letters.json. Their recordings are made by scripts/stories.ts. */
export const ready = (language: Language): Story[] => Object.entries(data[language] as Record<string, Part[]>).flatMap(([l, lines], n) => {
  const letter = nfc(l), words = ABC[language].starters.find((s) => s.letter === letter)?.words;
  if (!words) return [];
  const parts = [...lines.map((p) => ({ ...p, text: nfc(p.text) })), ending(words, language)];
  return { letter, words, parts, files: parts.map((_, i) => `/stories/${language}-${n + 1}-${i + 1}.mp3`) };
});
