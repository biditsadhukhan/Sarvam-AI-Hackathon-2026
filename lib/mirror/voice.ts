import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { sarvam } from "@/lib/server";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import { rewrite } from "./ask";
import { stem, type Word } from "./read";
import { holds, richest, swapped } from "./sentence";

/**
 * A cloned voice may only say what its owner just said, with native words put in. So the server signs the words it heard together with a
 * fingerprint of the recording, and later speaks only signed words, in the voice of that same recording. Nothing has to be stored for this.
 */
const LASTS_MS = 60 * 60_000;
const sign = (body: string) => createHmac("sha256", `mirror voice ${process.env.SARVAM_API_KEY}`).update(body).digest();
const print = (sound: Uint8Array) => createHash("sha256").update(sound).digest("base64url");

export function seal(words: Word[], language: Language, sound: Uint8Array, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ words, language, sound: print(sound), until: now + LASTS_MS })).toString("base64url");
  return `${body}.${sign(body).toString("base64url")}`;
}
export function unseal(pass: string, sound: Uint8Array, now = Date.now()): { words: Word[]; language: Language } | null {
  const [body, mark, more] = pass.split(".");
  if (!body || !mark || more !== undefined) return null;
  const want = sign(body), got = Buffer.from(mark, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  const { words, language, sound: heard, until } = JSON.parse(Buffer.from(body, "base64url").toString());
  return until > now && heard === print(sound) ? { words, language } : null;
}

const RATE = 16_000, HEAD = 44, LEAST_S = 5, SAMPLE_S = 12; // Sarvam asks for 10 to 15 seconds, and takes no more than 15
/** The fullest 12 seconds of a recording made by `pieces` in the browser, or null when it is another kind of file or too short to copy a voice from. */
export function sample(sound: Uint8Array) {
  const b = Buffer.from(sound.buffer, sound.byteOffset, sound.byteLength);
  if (b.length < HEAD + LEAST_S * RATE * 2 || b.toString("latin1", 0, 4) !== "RIFF" || b.readUInt16LE(22) !== 1 || b.readUInt32LE(24) !== RATE || b.readUInt16LE(34) !== 16) return null;
  const step = RATE / 2, blocks: number[] = []; // loudness of each half second
  for (let at = HEAD; at + step * 2 <= b.length; at += step * 2) {
    let sum = 0;
    for (let i = 0; i < step; i += 8) sum += Math.abs(b.readInt16LE(at + i * 2));
    blocks.push(sum);
  }
  const long = Math.min(blocks.length, SAMPLE_S * 2);
  let best = 0, most = -1;
  for (let i = 0; i + long <= blocks.length; i++) {
    const sum = blocks.slice(i, i + long).reduce((x, y) => x + y, 0);
    if (sum > most) { most = sum; best = i; }
  }
  const size = long * step * 2, out = Buffer.concat([b.subarray(0, HEAD), b.subarray(HEAD + best * step * 2, HEAD + best * step * 2 + size)]);
  out.writeUInt32LE(36 + size, 4); out.writeUInt32LE(size, 40);
  return out;
}

/** The speaker's richest sentence with native words put in, spoken in their own voice. `keep` are the English words they left swapped. */
export async function speakAs(words: Word[], keep: string[], language: Language, sound: Uint8Array) {
  const clip = sample(sound);
  const kept = words.map((w) => (w.swap && !keep.includes(stem(w.text).toLowerCase()) ? { ...w, swap: undefined } : w));
  const said = richest(kept);
  if (!clip || !said) return null;
  const smooth = await rewrite(said, language).catch(() => "");
  const text = holds(said, smooth) ? smooth : swapped(said, language);
  const form = new FormData();
  form.set("ref_audio", new File([new Uint8Array(clip)], "voice.wav", { type: "audio/wav" }));
  form.set("text", text);
  form.set("language_code", LANGUAGES[language].code);
  form.set("output_audio_codec", "mp3");
  form.set("remove_background_noise", "true");
  form.set("enable_qc", "true"); // listens to the result, so that a piece of the recording itself does not slip in
  form.set("enable_text_normalization", "true");
  const { audio_b64, audio } = await sarvam("/voices/clone", form, 40_000);
  return { said: said.map((w) => w.text).join(" "), text, audio: String(audio_b64 ?? audio) };
}
