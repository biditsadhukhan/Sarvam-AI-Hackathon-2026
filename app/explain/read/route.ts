import { recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { dictate, put, readPhoto } from "@/lib/message/ask";
import { english, LONGEST, MAX_PHOTO } from "@/lib/message/text";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** Fills the message box from a photo of a page, from speech, or from a text in English letters. All are passed to Sarvam and never stored here. */
export async function POST(req: Request) {
  const no = guard(req, "read");
  if (no) return no;
  const raw = await readBody(req, MAX_PHOTO + 10_000);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  const language = form.get("language"), photo = form.get("photo"), text = form.get("text");
  if (!isLanguage(language)) return fail("bad_request", 400);
  try {
    if (photo instanceof Blob) {
      if (photo.type !== "image/jpeg" || photo.size < 500) return fail("bad_photo", 400);
      const out = await readPhoto(new File([photo], "page.jpg", { type: "image/jpeg" }), language);
      return out.text ? Response.json(out) : fail("no_text", 422);
    }
    if (typeof text === "string") {
      if (!english(text) || text.length > LONGEST) return fail("bad_request", 400);
      return Response.json(await put(text, language));
    }
    const audio = recording(form.get("audio"));
    if (!audio) return fail("bad_audio", 400);
    const out = await dictate(audio, language);
    return out.text ? Response.json(out) : fail("bad_audio", 422);
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
