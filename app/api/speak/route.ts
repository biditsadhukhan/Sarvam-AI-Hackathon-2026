import { fail, guard, readJson, sarvam } from "@/lib/server";
import { nfc } from "@/lib/bengali";
import { isLanguage, LANGUAGES } from "@/lib/game/languages";

/** Speech for one short phrase or rhyme, in Bengali unless it says otherwise, that has no ready clip. */
export async function POST(req: Request) {
  const no = guard(req, "speak");
  if (no) return no;
  const body = await readJson(req);
  const { code, voice, letters } = LANGUAGES[isLanguage(body?.language) ? body.language : "bn"];
  const text = nfc(String(body?.text ?? "")).replace(/\s+/g, " ").trim();
  if (!text || text.length > 140 || !new RegExp(`^[${letters} ,।!?\\-–—']+$`).test(text)) return fail("bad_text", 400);
  try {
    const { audios } = await sarvam("/text-to-speech", {
      text: /[।!?]$/.test(text) ? text : `${text}।`,
      language_code: code, model: "bulbul:v4-flash", speaker: voice,
      pace: 0.8, temperature: 0.2, speech_sample_rate: 24000, output_audio_codec: "mp3",
    });
    return new Response(Buffer.from(audios[0], "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch { return fail("sarvam", 502); }
}
