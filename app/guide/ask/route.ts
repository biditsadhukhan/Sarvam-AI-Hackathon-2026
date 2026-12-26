import { MAX_FORM, recording } from "@/lib/game/hear";
import { isScreens } from "@/lib/game/languages";
import { choose, hearAny } from "@/lib/guide/ask";
import { isTopic } from "@/lib/guide/topics";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** A question to the voice guide → what was heard, in which language, the topic that answers it, and whether to go there. Nothing is stored. */
export async function POST(req: Request) {
  const no = guard(req, "ask");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); } catch { return fail("bad_request", 400); }
  const screens = form.get("screens"), here = form.get("here"), last = form.get("last"), audio = recording(form.get("audio"));
  if (!isScreens(screens) || !isTopic(here)) return fail("bad_request", 400);
  if (!audio) return fail("bad_audio", 400);
  try {
    const out = await hearAny(audio, screens);
    return Response.json(out.heard ? { ...out, ...await choose(out.heard, here, isTopic(last) ? last : null) } : { heard: "" });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
