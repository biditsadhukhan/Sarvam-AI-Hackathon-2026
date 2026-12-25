import { fail, guard } from "@/lib/server";
import { isLanguage, liveItems } from "@/lib/game/bank";

/** The items that can be played, shuffled. Answers stay on the server until an attempt is made. */
export async function GET(req: Request) {
  const no = guard(req, "board");
  if (no) return no;
  const q = new URL(req.url).searchParams;
  const language = q.get("language");
  if (!isLanguage(language) || (q.get("mode") ?? "name") !== "name") return fail("bad_request", 400);
  const items = liveItems(language)
    .map((i) => [Math.random(), { id: i.id, difficulty: i.difficulty, draft: !i.reviewer }] as const)
    .sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
