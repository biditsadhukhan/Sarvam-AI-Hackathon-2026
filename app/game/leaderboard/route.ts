import { who } from "@/lib/account";
import { fail, guard } from "@/lib/server";
import { isLanguage, liveItems } from "@/lib/game/bank";
import { board, hasDb, known } from "@/lib/game/db";
import { isId } from "@/lib/game/player";

/** One language's board. The player is whoever is logged in, or else the id in a header, so that it stays out of addresses and logs. */
export async function GET(req: Request) {
  const no = guard(req, "board");
  if (no) return no;
  const q = new URL(req.url).searchParams;
  const language = q.get("language"), period = q.get("period") ?? "week";
  if (!isLanguage(language) || (period !== "week" && period !== "all")) return fail("bad_request", 400);
  if (!hasDb()) return fail("no_db", 503);
  const id = (await who())?.id ?? req.headers.get("x-user-id");
  const userId = isId(id) ? id : null;
  try {
    const [rows, ids] = await Promise.all([board(language, period, userId), userId ? known(language, userId) : []]);
    const items = liveItems(language);
    return Response.json({ rows, known: ids.filter((x) => items.some((i) => i.id === x)).length, of: items.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { console.error("game db", (e as Error).message); return fail("no_db", 503); }
}
