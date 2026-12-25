import { fail, guard, readBody } from "@/lib/server";
import { isLanguage, liveItems } from "@/lib/game/bank";
import { board, hasDb, known, record } from "@/lib/game/db";
import { hear, MAX_FORM, recording } from "@/lib/game/hear";
import { judge, points } from "@/lib/game/judge";
import { cleanName, isId } from "@/lib/game/player";

/** One spoken answer. The recording is passed to Sarvam and never stored. */
export async function POST(req: Request) {
  const no = guard(req, "attempt");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }

  const language = form.get("language"), userId = form.get("userId"), nickname = cleanName(form.get("nickname"));
  if (!isLanguage(language) || form.get("mode") !== "name" || !isId(userId) || !nickname) return fail("bad_request", 400);
  const items = liveItems(language);
  const item = items.find((i) => i.id === form.get("itemId"));
  if (!item) return fail("bad_request", 400);
  const audio = recording(form.get("audio"));
  if (!audio) return fail("bad_audio", 400);

  let transcript: string;
  try { transcript = await hear(audio, language, item); }
  catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }

  const { right, borrowed } = judge(item, transcript);
  const score = points(item, right, Number(form.get("tookMs") ?? NaN));
  const result = { transcript, right, borrowed, native: item.native, score, ranked: false, rank: null as number | null, known: null as number | null, of: items.length };
  if (hasDb()) try {
    result.ranked = await record({ userId, nickname, language, mode: "name", itemId: item.id, score });
    const [rows, ids] = await Promise.all([board(language, "week", userId), known(language, userId)]);
    result.rank = rows.find((r) => r.you)?.rank ?? null;
    result.known = ids.filter((id) => items.some((i) => i.id === id)).length;
  } catch (e) { console.error("game db", (e as Error).message); } // the player still sees the answer, as practice
  return Response.json(result);
}
