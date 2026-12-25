import { fail, guard, readBody } from "@/lib/server";
import { DRAFTS, isLanguage, liveItems } from "@/lib/game/bank";
import { hear, MAX_FORM, recording } from "@/lib/game/hear";
import { judge, judgeHeard } from "@/lib/game/judge";

/** Transcribes one recording with and without word hints. For testers only, so it is closed on the live site. */
export async function POST(req: Request) {
  if (!DRAFTS) return fail("not_found", 404);
  const no = guard(req, "attempt");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  const language = form.get("language");
  const item = isLanguage(language) && liveItems(language).find((i) => i.id === form.get("itemId"));
  const audio = recording(form.get("audio"));
  if (!isLanguage(language) || !item || !audio) return fail("bad_request", 400);
  try {
    const [hinted, plain] = await Promise.all([hear(audio, language, [item, ...liveItems(language)]), hear(audio, language)]);
    return Response.json({ game: judgeHeard(item, { plain, hinted }).right, hinted: { text: hinted, right: judge(item, hinted).right }, plain: { text: plain, right: judge(item, plain).right } });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
