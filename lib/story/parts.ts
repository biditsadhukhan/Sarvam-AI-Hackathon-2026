import { nfc, phrase } from "@/lib/letters";
import { LANGUAGES, type Language } from "@/lib/game/languages";

/** How a line is said. Sarvam's latest TTS model also knows anger, crying and more, but these are the ones for a small child's story. */
export const FEELS = ["happy", "sad", "fear", "confused", "whisper", "shout"] as const;
export const SOUNDS = ["LAUGH", "SIGH"] as const;
export type Feel = (typeof FEELS)[number];
export type Part = { text: string; feel?: Feel; sound?: (typeof SOUNDS)[number] };

/** The model takes 500 characters with the tags, but a feeling fades after the first sentence, so each line is a request of its own. */
export const LONGEST = 130, MOST = 7;

/** A line for the acting voice that we wrote ourselves can also be angry. */
export type Acted = Omit<Part, "feel"> & { feel?: Feel | "angry" };
/** One line as the model reads it, e.g. "<happy>… [LAUGH]". */
export const script = ({ text, feel, sound }: Acted) => `${feel ? `<${feel}>` : ""}${text}${sound ? ` [${sound}]` : ""}`;

/** A line made only of the language's own letters and plain punctuation: no tags, no other script, nothing the model would read out wrongly. Null when it is not. */
export function clean(value: unknown, language: Language): Part | null {
  const v = (value ?? {}) as Record<string, unknown>;
  const text = nfc(String(v.text ?? "")).replace(/["“”‘*]/g, "").replace(/\s+/g, " ").trim();
  if (text.length < 2 || text.length > LONGEST || !new RegExp(`^[${LANGUAGES[language].letters} ,।.!?…\\-–—'’]+$`).test(text)) return null;
  const feel = FEELS.find((f) => f === v.feel), sound = SOUNDS.find((s) => s === v.sound);
  return { text, ...(feel && { feel }), ...(sound && { sound }) };
}

/** Whether a line has the word, also with an ending on it. */
export const has = (text: string, word: string) => text.includes(word) || (word.length > 3 && text.includes(word.slice(0, -1)));

/** How every story ends: the letter and its two words, for the child to call out along with it. */
export const ending = (words: readonly string[], language: Language): Part => ({ text: `${words.map((w) => phrase(w, language)).join("! ")}!`, feel: "happy" });
