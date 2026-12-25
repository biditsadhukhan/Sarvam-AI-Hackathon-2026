import { explain } from "@/lib/explain/ask";
import { isListener } from "@/lib/explain/find";
import { topic } from "@/lib/explain/topics";
import { hear, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { MAX_MIRROR } from "@/lib/mirror/read";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60; // one call to hear and up to three to read

/** Marks the hard words of one recording or one written message. Both are passed to Sarvam and never stored. */
export async function POST(req: Request) {
  const no = guard(req, "explain");
  if (no) return no;
  const raw = await readBody(req, MAX_MIRROR);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  const language = form.get("language"), listener = form.get("listener"), text = form.get("text");
  if (!isLanguage(language) || !isListener(listener)) return fail("bad_request", 400);
  const audio = text === null ? recording(form.get("audio")) : null;
  if (text === null && !audio) return fail("bad_audio", 400);
  try { return Response.json(await explain(audio ? await hear(audio, language) : String(text).slice(0, 900), language, listener, topic(form.get("topic"), listener))); }
  catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
