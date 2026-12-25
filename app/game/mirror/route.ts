import { fail, guard, readBody } from "@/lib/server";
import { isLanguage, liveItems } from "@/lib/game/bank";
import { hear, recording } from "@/lib/game/hear";
import { mirror } from "@/lib/mirror/ask";
import { sample, seal } from "@/lib/mirror/voice";
import { MAX_MIRROR, MIRROR_LANGUAGES } from "@/lib/mirror/read";

export const maxDuration = 60; // one call to hear and up to four to read

/** One recording, or one piece of a long one, as sorted words. Sound and text are passed to Sarvam and never stored. */
export async function POST(req: Request) {
  const no = guard(req, "mirror");
  if (no) return no;
  const raw = await readBody(req, MAX_MIRROR);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  const language = form.get("language"), audio = recording(form.get("audio"));
  if (!isLanguage(language) || !MIRROR_LANGUAGES.includes(language)) return fail("bad_request", 400);
  if (!audio) return fail("bad_audio", 400);
  try {
    const words = await mirror(await hear(audio, language), language, liveItems(language));
    // Only speech recorded here can be spoken back in the same voice. An upload may be somebody else's.
    const sound = form.get("live") === "1" && words.some((w) => w.swap) ? new Uint8Array(await audio.arrayBuffer()) : null;
    return Response.json({ words, pass: sound && sample(sound) ? seal(words, language, sound) : null });
  }
  catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
