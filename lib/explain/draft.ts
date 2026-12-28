import { english, sentences } from "@/lib/message/text";
import { count, type Hard, type Listener } from "./find";

/** Whom the agent may word a message for. A model must not reword a policy, and in the news it is the English that goes, not the formal words. */
export const wordsFor = (listener: Listener): listener is "patient" | "grandmother" => listener === "patient" || listener === "grandmother";
export const ROUNDS = 3, MOST_SENTENCES = 8;

/** What is wrong with a draft. Empty lists and true mean that nothing was found. */
export type Found = { /** Words that are still hard. */ hard: string[]; /** Words that may be hard, but nobody had an easier one for them. They are no reason for another round, and they are shown. */ maybe: string[]; /** Sentences of the original that it does not say any more. */ lost: string[]; /** Its own sentences that the original does not say. */ added: string[]; /** Whether every number is the same. */ numbers: boolean };
/** What the agent tells the screen while it works. */
export type Step =
  | { step: "find"; hard: string[] }
  | { step: "draft"; round: number; text: string }
  | { step: "check"; round: number } & Found
  | { step: "listen"; round: number; say: string; english: string | null; missed: string[] }
  | { step: "done"; /** Everything was in order. */ clear: boolean; /** Null when no draft was safe to show. */ text: string | null; english: string | null; round: number; /** Hard words that are left in it, those that may be hard as well. */ hard: string[] }
  | { step: "failed"; error: string };

/** The same numbers, each as often: a dose that was doubled, dropped or made up shows here, whatever a model says. */
export const sameNumbers = (before: string, now: string) => { const a = count(before).sort(), b = count(now).sort(); return a.length === b.length && a.every((x, i) => x === b[i]); };
/**
 * Names of things that have to be said by their name, in English letters and in every script. A PIN once became "the secret number", and so did the OTP beside it, and three models found nothing wrong with that.
 */
const NAMES: Record<string, RegExp> = {
  PIN: /\bPIN\b|पिन|পিন|పిన్|பின்(?=[ ,.]|$)|પિન|ಪಿನ್|പിൻ|പിന്ന|ପିନ୍|ਪਿੰਨ|ਪਿਨ/iu,
  OTP: /\bOTP\b|ओटीपी|ওটিপি|ఓటీపీ|ஓடிபி|ઓટીપી|ಒಟಿಪಿ|ഒടിപി|ଓଟିପି|ਓਟੀਪੀ/iu,
  ORS: /\bO\.?R\.?S\b|ओआरएस|ओ\.आर\.एस|ওআরএস|ఓఆర్ఎస్|ஓஆர்எஸ்|ஓ\.ஆர்\.எஸ்|ઓઆરએસ|ಒಆರ್‌?ಎಸ್|ഒആർഎസ്|ଓଆରଏସ|ਓਆਰਐੱ?ਸ/iu,
};
/** The names of the original that a draft does not say. */
export const unnamed = (before: string, now: string) => Object.keys(NAMES).filter((n) => NAMES[n].test(before) && !NAMES[n].test(now));
/** English words that nearly everyone in India uses, so a draft may have them in English letters too. */
const COMMON = /^(high|BP|ORS|PIN|OTP|sugar|doctor|hospital|tablet)$/i;
const named = (word: string) => COMMON.test(word) || Object.values(NAMES).some((n) => n.test(word));
/** Without the words that the app itself had asked for. The model that looks for hard words finds some in nearly anything: it once called "high" hard in "high BP", right after the app had offered that, and the next draft said only "BP". */
export const unasked = (now: Hard[], first: Hard[]) => { const asked = first.flatMap((h) => (h.easy ? [h.easy.text] : [])).join(" "); return now.filter((h) => h.by !== "ai" || !(asked.includes(h.said) || named(h.said))); };
/** The words of a draft that are worth another round: our list has it, it was hard in the original, or there is an easier one for it. */
export const still = (now: Hard[], first: Hard[]) => { const were = new Set(first.map((h) => h.said)); return unasked(now, first).filter((h) => h.by !== "ai" || were.has(h.said) || h.easy); };
/** It says nothing false. It may still have hard words. */
export const safe = (f: Found) => f.numbers && !f.lost.length && !f.added.length;
export const fine = (f: Found) => safe(f) && !f.hard.length;

/** What a model wrote, when it can be a message at all: in the language's own letters, with no English word that was not there, and not much longer. Otherwise null. */
export function readDraft(raw: string, letters: string, before: string): string | null {
  const text = raw.normalize("NFC").replace(/["“”*#]/g, "").replace(/\s+/g, " ").trim(), had = before.toLowerCase();
  if (!new RegExp(`[${letters}]`).test(text) || text.length > Math.min(900, before.length * 2.5 + 60) || !sentences(text).length || sentences(text).length > MOST_SENTENCES * 2) return null;
  if ((text.match(/\p{Script=Latin}+/gu) ?? []).some((w) => !COMMON.test(w) && !had.includes(w.toLowerCase()))) return null;
  return new RegExp(`^(?:[${letters}\\u0964\\u0965]|[^\\p{L}\\p{M}]|\\p{Script=Latin}|[\\u200c\\u200d])+$`, "u").test(text) ? text : null;
}
/** Whether a message can be given to the agent. */
export const takes = (text: string, letters: string) => !english(text) && new RegExp(`[${letters}]`).test(text) && sentences(text).length <= MOST_SENTENCES;
/** Reads the steps as they arrive, one JSON object a line. The rest is the start of a line that is not whole yet. */
export function lines(buffer: string): { steps: Step[]; rest: string } { const all = buffer.split("\n"), rest = all.pop()!; return { steps: all.filter(Boolean).map((x) => JSON.parse(x) as Step), rest }; }
