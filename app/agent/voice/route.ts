import { womanOf } from "@/lib/explain/listener";
import { isLanguage, LANGUAGES } from "@/lib/game/languages";
import { fail, guard, readJson, sarvam } from "@/lib/server";

export const maxDuration = 60;

/** One line of the agent, out loud: a sentence that the sender wrote, or one of its own. `slow` is for a part that did not come across the first time. It is not stored. */
export async function POST(req: Request) {
  const no = guard(req, "agent");
  if (no) return no;
  const body = await readJson(req), language = body?.language, text = String(body?.text ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  if (!isLanguage(language) || !text || text.length > 900) return fail("bad_request", 400);
  if (!/\p{L}/u.test(text)) return fail("bad_request", 400);
  try {
    const { audios } = await sarvam("/text-to-speech", { text, language_code: LANGUAGES[language].code, model: "bulbul:v4-flash", speaker: womanOf(language), pace: body?.slow === true ? .75 : .9, temperature: .3, output_audio_codec: "mp3" }, 30_000);
    return new Response(Buffer.from(audios[0], "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600" } });
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
