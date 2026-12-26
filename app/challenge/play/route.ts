import { who } from "@/lib/account";
import { score, task } from "@/lib/challenge/score";
import { isLanguage, liveItems } from "@/lib/game/bank";
import { board, hasDb, record } from "@/lib/game/db";
import { hear, recording } from "@/lib/game/hear";
import { mirror } from "@/lib/mirror/ask";
import { MAX_MIRROR } from "@/lib/mirror/read";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** One try at a challenge. The score is worked out here, and kept only for someone who is logged in. The recording is never stored. */
export async function POST(req: Request) {
  const no = guard(req, "challenge");
  if (no) return no;
  const raw = await readBody(req, MAX_MIRROR);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }
  const language = form.get("language"), asked = task(form.get("task")), audio = recording(form.get("audio"));
  if (!isLanguage(language) || !asked) return fail("bad_request", 400);
  if (!audio) return fail("bad_audio", 400);
  let words;
  const player = who();
  try { words = await mirror(await hear(audio, language), language, liveItems(language)); }
  catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
  const result = score(words), me = await player, standing = { ranked: false, rank: null as number | null };
  if (me?.nickname && hasDb() && result.native + result.missed > 0) try {
    standing.ranked = await record({ userId: me.id, nickname: me.nickname, language, mode: "challenge", itemId: asked.id, score: result.score });
    standing.rank = (await board(language, "week", me.id)).find((r) => r.you)?.rank ?? null;
  } catch (e) { console.error("game db", (e as Error).message); } // the result is still shown, as practice
  return Response.json({ words, ...result, ...standing });
}
