import { fail, guard, readBody } from "@/lib/server";
import { hearRepeat, MAX_FORM, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { repeated } from "@/lib/game/repeat";

/** Did the learner say what they were shown? For practice only, so the page says what to expect. The recording is never stored. */
export async function POST(req: Request) {
  const no = guard(req, "say");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  const language = form.get("language"), kind = form.get("kind");
  const forms = form.getAll("form").filter((f): f is string => typeof f === "string" && !!f.trim() && f.length <= 140).slice(0, 10);
  if (!isLanguage(language) || (kind !== "letter" && kind !== "word" && kind !== "line") || !forms.length) return fail("bad_request", 400);
  const audio = recording(form.get("audio"));
  if (!audio) return fail("bad_audio", 400);
  try {
    const transcript = await hearRepeat(audio, language);
    return Response.json({ transcript, right: repeated(kind, forms, transcript) });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
