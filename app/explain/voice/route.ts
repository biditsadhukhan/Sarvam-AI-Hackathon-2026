import { isLanguage, LANGUAGES } from "@/lib/game/languages";
import { fail, guard, readJson, sarvam } from "@/lib/server";

export const maxDuration = 60;

/** The speaker's own message, read out as a sound file to send. It is not stored. */
export async function POST(req: Request) {
  const no = guard(req, "note");
  if (no) return no;
  const body = await readJson(req), language = body?.language, text = String(body?.text ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (!isLanguage(language) || !text || text.length > 900) return fail("bad_request", 400);
  const { code, voice, letters } = LANGUAGES[language];
  if (!new RegExp(`[${letters}]`).test(text)) return fail("bad_request", 400);
  try {
    const { audios } = await sarvam("/text-to-speech", { text, language_code: code, model: "bulbul:v4-flash", speaker: voice, pace: .9, temperature: .3, output_audio_codec: "mp3" }, 40_000);
    return new Response(Buffer.from(audios[0], "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
