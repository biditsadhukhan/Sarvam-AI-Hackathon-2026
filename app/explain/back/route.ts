import { isListener } from "@/lib/explain/find";
import { words } from "@/lib/explain/link";
import { inEnglish, reached } from "@/lib/explain/listener";
import { topic as find } from "@/lib/explain/topics";
import { hear, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { LONGEST } from "@/lib/message/text";
import { MAX_MIRROR } from "@/lib/mirror/read";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** What a real person understood of a message, out loud or in writing. It is passed to Sarvam and never stored: they send the answer back themselves. */
export async function POST(req: Request) {
  const no = guard(req, "back");
  if (no) return no;
  const raw = await readBody(req, MAX_MIRROR);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); } catch { return fail("bad_request", 400); }
  const language = form.get("language"), listener = form.get("listener"), told = form.get("told"), text = form.get("text");
  const topic = isListener(listener) ? find(form.get("topic"), listener) : undefined;
  if (!isLanguage(language) || !topic || typeof told !== "string" || !words(told) || told.length > LONGEST) return fail("bad_request", 400);
  const audio = text === null ? recording(form.get("audio")) : null;
  if (text === null && !audio) return fail("bad_audio", 400);
  try {
    const said = (audio ? await hear(audio, language) : String(text)).normalize("NFC").replace(/\s+/g, " ").trim().slice(0, LONGEST);
    if (!words(said)) return fail("bad_audio", 422);
    const [got, english] = await Promise.all([reached(told, said, language, topic), inEnglish(said)]);
    return Response.json({ said, got, english: english?.replace(/\s+/g, " ").slice(0, LONGEST) ?? null });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
