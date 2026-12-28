import { isListener } from "@/lib/explain/find";
import { talks, type Gap } from "@/lib/explain/gaps";
import { aloud, question, reply, sayBack, type Scene } from "@/lib/explain/listener";
import { nod, topic as find } from "@/lib/explain/topics";
import { hear, MAX_FORM, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

const text = (v: FormDataEntryValue | null, most: number) => (typeof v === "string" ? v.normalize("NFC").trim().slice(0, most) : "");
const list = (v: FormDataEntryValue | null): unknown => { try { return JSON.parse(String(v)); } catch { return null; } };
/** What the listener did not get, checked, or null. */
function gapOf(v: unknown, points: number): Gap | null {
  const g = (v ?? {}) as { word?: unknown; means?: unknown; point?: unknown };
  if (typeof g.word === "string" && g.word.trim() && g.word.length <= 80) return { word: g.word, ...(typeof g.means === "string" && g.means && g.means.length <= 120 && { means: g.means }) };
  return Number.isInteger(g.point) && Number(g.point) >= 0 && Number(g.point) < points ? { point: Number(g.point) } : null;
}

/** One turn of the listener: a polite nod, a question about a gap, what she makes of the answer, or what she takes away. Nothing is stored. */
export async function POST(req: Request) {
  const no = guard(req, "talk");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); } catch { return fail("bad_request", 400); }
  const language = form.get("language"), listener = form.get("listener"), step = form.get("step"), said = text(form.get("said"), 1500);
  if (!isLanguage(language) || !isListener(listener) || !talks(listener)) return fail("bad_request", 400);
  const topic = find(form.get("topic"), listener), scene = { language, listener, topic } as Scene, gap = gapOf(list(form.get("gap")), topic?.points.length ?? 0);
  const speak = async <T extends { say: string }>(out: T) => Response.json({ ...out, audio: await aloud(out.say, language) });
  try {
    if (step === "nod") return await speak({ say: nod(language, listener), english: "Yes, yes, all right." });
    if (step === "ask" && gap && said) return await speak(await question(scene, said, gap));
    if (step === "answer" && gap) {
      const audio = form.has("audio") ? recording(form.get("audio")) : null;
      if (form.has("audio") && !audio) return fail("bad_audio", 400);
      const answer = audio ? await hear(audio, language) : text(form.get("text"), 500);
      return answer ? await speak({ heard: answer, ...await reply(scene, gap, text(form.get("asked"), 300), answer) }) : Response.json({ heard: "" });
    }
    if (step === "back" && said) {
      const points = list(form.get("points")), unclear = list(form.get("unclear"));
      const back = await sayBack(scene, said, Array.isArray(points) && points.length === topic?.points.length ? points.map(Boolean) : null, Array.isArray(unclear) ? unclear.slice(0, 3).map((x) => String(x).slice(0, 80)) : []);
      return back ? await speak(back) : Response.json({ say: "", audio: null });
    }
    return fail("bad_request", 400);
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
