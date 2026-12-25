import { fail, guard, readBody, sarvam } from "@/lib/server";
import { isLanguage, LANGUAGES } from "@/lib/game/languages";

/** The parent's spoken note, as text. The recording is passed on and never stored here. */
export async function POST(req: Request) {
  const no = guard(req, "listen");
  if (no) return no;
  const language = new URL(req.url).searchParams.get("language");
  if (!isLanguage(language)) return fail("bad_request", 400);
  const type = (req.headers.get("content-type") ?? "").split(";")[0];
  const ext = { "audio/webm": "webm", "audio/mp4": "mp4", "audio/ogg": "ogg", "audio/wav": "wav" }[type];
  if (!ext) return fail("bad_audio", 415);
  const audio = await readBody(req, 1_500_000);
  if (!audio || audio.length < 500) return fail("bad_audio", 400);
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(audio)], { type }), `note.${ext}`);
  form.set("model", "saaras:v4");
  form.set("mode", "transcribe");
  form.set("language_code", LANGUAGES[language].code);
  try {
    const { transcript } = await sarvam("/speech-to-text", form);
    return Response.json({ text: String(transcript ?? "").trim().slice(0, 400) });
  } catch { return fail("sarvam", 502); }
}
