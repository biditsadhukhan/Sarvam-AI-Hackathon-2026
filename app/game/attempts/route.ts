import { who } from "@/lib/account";
import { fail, guard, readBody } from "@/lib/server";
import { isLanguage, liveItems, liveLines } from "@/lib/game/bank";
import { board, hasDb, known, record } from "@/lib/game/db";
import { hear, hearAnswer, MAX_FORM, recording } from "@/lib/game/hear";
import { judgeHeard, judgeLine, points, type Heard } from "@/lib/game/judge";
import { report } from "@/lib/game/report";
import { cleanName, isId } from "@/lib/game/player";

const unheard = (e: unknown) => (/busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502));

/** One spoken answer. The recording is passed to Sarvam and never stored. */
export async function POST(req: Request) {
  const no = guard(req, "attempt");
  if (no) return no;
  const raw = await readBody(req, MAX_FORM);
  let form: FormData;
  try { form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData(); }
  catch { return fail("bad_request", 400); }

  const language = form.get("language"), mode = form.get("mode"), me = await who(), userId = me?.nickname ? me.id : form.get("userId"), nickname = me?.nickname || cleanName(form.get("nickname"));
  if (!isLanguage(language)) return fail("bad_request", 400);
  const items = liveItems(language);
  if (mode === "talk" || mode === "upload") { // never ranked, so it needs no player; an upload comes in pieces
    const audio = recording(form.get("audio"));
    if (!audio) return fail("bad_audio", 400);
    try { return Response.json(report(items, await hear(audio, language))); } catch (e) { return unheard(e); }
  }
  if (!isId(userId) || !nickname) return fail("bad_request", 400);
  const itemId = form.get("itemId");
  const item = mode === "name" ? items.find((i) => i.id === itemId) : undefined;
  const line = mode === "swap" ? liveLines(language).find((l) => l.id === itemId) : undefined;
  if (!item && !line) return fail("bad_request", 400);
  const audio = recording(form.get("audio"));
  if (!audio) return fail("bad_audio", 400);

  const asked = item ? [item] : items.filter((i) => line!.words.some((w) => w.item === i.id));
  let heard: Heard;
  try { heard = await hearAnswer(audio, language, asked, items); }
  catch (e) { return unheard(e); }

  let answer;
  if (item) {
    const { right, borrowed } = judgeHeard(item, heard);
    answer = { right, borrowed, native: item.native, score: points(item, right, Number(form.get("tookMs") ?? NaN)) };
  } else answer = judgeLine(line!, items, heard);

  const standing = { ranked: false, rank: null as number | null, known: null as number | null, of: items.length };
  if (hasDb()) try {
    standing.ranked = await record({ userId, nickname, language, mode: item ? "name" : "swap", itemId: (item ?? line)!.id, score: answer.score });
    const [rows, ids] = await Promise.all([board(language, "week", userId), known(language, userId)]);
    standing.rank = rows.find((r) => r.you)?.rank ?? null;
    standing.known = ids.filter((id) => items.some((i) => i.id === id)).length;
  } catch (e) { console.error("game db", (e as Error).message); } // the player still sees the answer, as practice
  return Response.json({ transcript: heard.hinted ?? heard.plain, ...answer, ...standing });
}
