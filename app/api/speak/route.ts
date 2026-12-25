import { fail, guard, readJson, sarvam } from "@/lib/server";
import { nfc } from "@/lib/bengali";

/** Speech for one short Bengali phrase or rhyme that has no ready clip. */
export async function POST(req: Request) {
  const no = guard(req, "speak");
  if (no) return no;
  const text = nfc(String((await readJson(req))?.text ?? "")).replace(/\s+/g, " ").trim();
  if (!text || text.length > 140 || !/^[\u0980-\u09ff ,।!?\-–—']+$/.test(text)) return fail("bad_text", 400);
  try {
    const { audios } = await sarvam("/text-to-speech", {
      text: /[।!?]$/.test(text) ? text : `${text}।`,
      language_code: "bn-IN", model: "bulbul:v4-flash", speaker: "roopa_bn_conversational",
      pace: 0.8, temperature: 0.2, speech_sample_rate: 24000, output_audio_codec: "mp3",
    });
    return new Response(Buffer.from(audios[0], "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch { return fail("sarvam", 502); }
}
