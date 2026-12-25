import { fail, guard, readBody } from "@/lib/server";
import { recording } from "@/lib/game/hear";
import { MAX_MIRROR } from "@/lib/mirror/read";
import { speakAs, unseal } from "@/lib/mirror/voice";

export const maxDuration = 60;

/** Says the speaker's own sentence in their own voice, with Bengali words put in. The voice is copied for this one call, and no voice is saved. */
export async function POST(req: Request) {
  const no = guard(req, "voice");
  if (no) return no;
  const raw = await readBody(req, MAX_MIRROR);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  if (form.get("consent") !== "1") return fail("bad_request", 400);
  const audio = recording(form.get("audio"));
  if (!audio) return fail("bad_audio", 400);
  const sound = new Uint8Array(await audio.arrayBuffer());
  const pass = unseal(String(form.get("pass") ?? ""), sound);
  if (!pass) return fail("bad_request", 400);
  const keep = form.getAll("keep").map((k) => String(k).toLowerCase());
  try {
    const out = await speakAs(pass.words, keep, pass.language, sound);
    return out ? Response.json(out, { headers: { "Cache-Control": "no-store" } }) : fail("bad_audio", 400);
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
