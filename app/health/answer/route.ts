import { hearRepeat, MAX_FORM, recording } from "@/lib/game/hear";
import { isLanguage } from "@/lib/game/languages";
import { sort, understood } from "@/lib/health/ask";
import { clean, MOST, type Medicine } from "@/lib/health/plan";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** What the patient said: either when they will take medicine `about`, or a question. The recording is never stored. */
export async function POST(req: Request) {
  const no = guard(req, "answer");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData, list: unknown;
  try {
    form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData();
    list = JSON.parse(String(form.get("medicines")));
  } catch { return fail("bad_request", 400); }
  const language = form.get("language"), medicines = Array.isArray(list) && list.length <= MOST ? list.map(clean) : [], about = form.get("about");
  if (!isLanguage(language) || !medicines.length || medicines.includes(null)) return fail("bad_request", 400);
  const asked = about === null ? null : medicines[Number(about)];
  if (asked === undefined) return fail("bad_request", 400);
  const audio = recording(form.get("audio"));
  if (!audio) return fail("bad_audio", 400);
  try {
    const heard = await hearRepeat(audio, language);
    if (!heard) return Response.json({ heard });
    return Response.json(asked ? { heard, right: await understood(heard, asked, language) } : { heard, ...await sort(heard, medicines as Medicine[], language) });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
