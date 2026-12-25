import "server-only";
import { sarvam } from "@/lib/server";
import { unsettled, type Heard, type Item } from "./judge";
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

/** English words come back in Latin script. Hints are native words only; Sarvam takes 50. */
export async function hear(audio: File, language: Language, hints: Item[] = []) {
  await room();
  const form = new FormData();
  form.set("file", audio);
  form.set("model", "saaras:v4");
  form.set("mode", "codemix");
  form.set("language_code", LANGUAGES[language].code);
  const terms = [...new Set(hints.flatMap((i) => i.native.map((f) => f.text)))].slice(0, 50);
  if (terms.length) form.set("keyterms", JSON.stringify(terms));
  const { transcript } = await sarvam("/speech-to-text", form);
  return String(transcript ?? "").trim().slice(0, 1500);
}

/**
 * Listens without hints, and again with them only if that settles nothing. Hints rescue rare words (কেদারা came back as "কে দ্বারা"),
 * but they also make Saaras write a native word when the borrowed one was said ("table" came back as மேஜை), so they never overrule it.
 */
export async function hearAnswer(audio: File, language: Language, asked: Item[], items: Item[]): Promise<Heard> {
  const plain = await hear(audio, language);
  return unsettled(asked, plain) ? { plain, hinted: await hear(audio, language, [...asked, ...items]) } : { plain };
}
