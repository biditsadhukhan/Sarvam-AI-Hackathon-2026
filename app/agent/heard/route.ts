import { judge } from "@/lib/agent/judge";
import { canAsk, words } from "@/lib/explain/link";
import { inEnglish } from "@/lib/explain/listener";
import { hear, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { LONGEST } from "@/lib/message/text";
import { MAX_MIRROR } from "@/lib/mirror/read";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** One answer to the agent, out loud or in writing, and what it shows. It is passed to Sarvam and never stored: whoever gave it sends it back themselves. */
export async function POST(req: Request) {
  const no = guard(req, "heard");
  if (no) return no;
  const raw = await readBody(req, MAX_MIRROR);
  let form: FormData, points: unknown;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); points = JSON.parse(String(form.get("points"))); } catch { return fail("bad_request", 400); }
  const language = form.get("language"), text = form.get("text"), at = form.get("at") ? Number(form.get("at")) : null;
  if (!isLanguage(language) || !Array.isArray(points) || !points.every((p) => typeof p === "string") || !canAsk({ from: "ok", back: null, points }) || (at !== null && !(Number.isInteger(at) && at >= 0 && at < points.length))) return fail("bad_request", 400);
  const audio = text === null ? recording(form.get("audio")) : null;
  if (text === null && !audio) return fail("bad_audio", 400);
  try {
    const said = (audio ? await hear(audio, language) : String(text)).normalize("NFC").replace(/\s+/g, " ").trim().slice(0, LONGEST);
    if (!words(said)) return fail("bad_audio", 422);
    const [out, english] = await Promise.all([judge(points, said, language, at), inEnglish(said)]);
    return Response.json({ said, ...out, english: english?.replace(/\s+/g, " ").slice(0, LONGEST) ?? null });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
