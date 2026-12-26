import { isLanguage, LANGUAGES } from "@/lib/game/languages";
import { explain, line, LINES, type Line } from "@/lib/health/lines";
import { clean } from "@/lib/health/plan";
import { fail, guard, readJson, sarvam } from "@/lib/server";

/** The voice helper's next sentence. It takes a medicine or the name of a fixed line, never a free text. */
export async function POST(req: Request) {
  const no = guard(req, "tell");
  if (no) return no;
  const body = await readJson(req), language = body?.language, medicine = clean(body?.medicine);
  if (!isLanguage(language) || (!medicine && !LINES.includes(body?.line as Line))) return fail("bad_request", 400);
  const { code, voice } = LANGUAGES[language];
  try {
    const { audios } = await sarvam("/text-to-speech", { text: medicine ? explain(medicine, language) : line(body!.line as Line, language),
      language_code: code, model: "bulbul:v4-flash", speaker: voice, pace: 0.85, temperature: 0.2, speech_sample_rate: 24000, output_audio_codec: "mp3" });
    return new Response(Buffer.from(audios[0], "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
