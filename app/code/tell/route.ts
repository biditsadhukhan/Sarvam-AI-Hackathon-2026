import { answer, check, PAGE, tellFile, tellLines, walk } from "@/lib/code/ask";
import { planOf } from "@/lib/code/graph";
import { linkOf, readLink } from "@/lib/code/link";
import { filesOf } from "@/lib/code/unpack";
import { aloud, inEnglish } from "@/lib/explain/listener";
import { hear, MAX_FORM, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

const text = (v: FormDataEntryValue | null, most: number) => (typeof v === "string" ? v.normalize("NFC").trim().slice(0, most) : "");
/** Names from code as a voice can say them: get_user_name is three words. */
const sayable = (s: string) => s.replace(/_+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\(\)/g, "").replace(/\.(?=[a-z]{1,4}\b)/gi, " dot ").trim();

/** One thing about an open project: the walk through it, a file, a line, an answer, whether an explanation got it right, or any of these out loud. Nothing is stored. */
export async function POST(req: Request) {
  const no = guard(req, "code");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); } catch { return fail("bad_request", 400); }
  const language = form.get("language"), step = form.get("step"), given = text(form.get("text"), 1200);
  if (!isLanguage(language)) return fail("bad_request", 400);
  try {
    if (step === "say") { const audio = given && await aloud(sayable(given), language); return audio ? new Response(Buffer.from(audio, "base64"), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } }) : fail("sarvam", 502); }
    if (step === "english") { const english = given && await inEnglish(given); return english ? Response.json({ english }) : fail("sarvam", 502); }
    const audio = form.has("audio") ? recording(form.get("audio")) : null;
    if (form.has("audio") && !audio) return fail("bad_audio", 400);
    const said = audio ? await hear(audio, language) : given;
    if (step === "check") {
      let points: unknown; try { points = JSON.parse(text(form.get("points"), 1500)); } catch { return fail("bad_request", 400); }
      if (!Array.isArray(points) || !points.length || points.length > 3) return fail("bad_request", 400);
      return Response.json(said ? { heard: said, right: await check(points.map((p) => String(p).slice(0, 300)), said) } : { heard: "" });
    }
    const repo = readLink(text(form.get("link"), 400));
    if (!repo) return fail("bad_link", 400);
    const files = await filesOf(repo), path = text(form.get("path"), 400).normalize(), i = files.findIndex((f) => f.path.normalize("NFC") === path);
    if (step === "text") return i < 0 ? fail("bad_request", 400) : Response.json({ text: files[i].text });
    const plan = planOf(files), name = linkOf(repo).split("/").slice(3).join("/");
    if (step === "walk") return Response.json(await walk(name, files, plan, language));
    if (step === "ask") return Response.json(said ? { heard: said, ...await answer(name, files, plan, said.slice(0, 400), i < 0 ? null : i, language) } : { heard: "" });
    const from = Number(form.get("from")), to = Number(form.get("to") ?? from);
    if (i < 0 || !Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > plan.files[i].lines) return fail("bad_request", 400);
    if (step === "file") return Response.json({ ...await tellFile(name, files, plan, i, from, language), next: from + PAGE <= plan.files[i].lines ? from + PAGE : null });
    if (step === "lines" && to - from < 20) return Response.json({ say: await tellLines(files, plan, i, from, to, language) });
    return fail("bad_request", 400);
  } catch (e) { const m = (e as Error).message; return /busy|429/.test(m) ? fail("busy", 429) : m === "no_repo" || m === "too_big" ? fail(m, 422) : fail("sarvam", 502); }
}
