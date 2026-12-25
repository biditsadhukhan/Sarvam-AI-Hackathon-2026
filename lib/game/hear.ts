import "server-only";
import { sarvam } from "@/lib/server";
import type { Item } from "./judge";
import { LANGUAGES, type Language } from "./languages";

const TYPES: Record<string, string> = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg", "audio/wav": "wav" };
export const MAX_FORM = 900_000;

/** Sarvam allows 60 requests a minute on this plan. Wait briefly for room under that, then give up. */
const PER_MINUTE = 50, PATIENCE_MS = 6_000;
let sent: number[] = [];
async function room() {
  const giveUp = Date.now() + PATIENCE_MS;
  for (;;) {
    const now = Date.now();
    sent = sent.filter((t) => t > now - 60_000);
    if (sent.length < PER_MINUTE) { sent.push(now); return; }
    if (now > giveUp) throw new Error("busy");
    await new Promise((r) => setTimeout(r, 250));
  }
}

/**
 * For Listen and repeat: everything written in the language's own script. The mode `hear` uses writes some single letters as numbers and
 * some native words in Latin script. No word hints: they pull what was heard towards the expected word, so a wrong word could pass.
 */
export async function hearRepeat(audio: File, language: Language) {
  await room();
  const form = new FormData();
  form.set("file", audio);
  form.set("model", "saaras:v4");
  form.set("mode", "transcribe");
  form.set("language_code", LANGUAGES[language].code);
  const { transcript } = await sarvam("/speech-to-text", form);
  return String(transcript ?? "").trim().slice(0, 400);
}

/** The uploaded recording, or null when it is missing, too short or not a type browsers record. */
export function recording(value: FormDataEntryValue | null) {
  if (!(value instanceof Blob) || value.size < 500) return null;
  const type = value.type.split(";")[0];
  return TYPES[type] ? new File([value], `say.${TYPES[type]}`, { type }) : null;
}

/** English words come back in Latin script. Hints always hold the native and the borrowed forms, so neither gets a head start. */
export async function hear(audio: File, language: Language, hints: Item[] = []) {
  await room();
  const form = new FormData();
  form.set("file", audio);
  form.set("model", "saaras:v4");
  form.set("mode", "codemix");
  form.set("language_code", LANGUAGES[language].code);
  const terms = hints.flatMap((i) => [...i.native.map((f) => f.text), ...i.borrowed]);
  if (terms.length && terms.length <= 50) form.set("keyterms", JSON.stringify(terms)); // Sarvam takes 50 at most
  const { transcript } = await sarvam("/speech-to-text", form);
  return String(transcript ?? "").trim().slice(0, 1500);
}
