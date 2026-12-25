import { fail, guard } from "@/lib/server";
import { isLanguage, liveItems, liveLines } from "@/lib/game/bank";

/** The pictures that can be played, shuffled, or the lines for Swap it. Answers stay on the server until an attempt is made. */
export async function GET(req: Request) {
  const no = guard(req, "board");
  if (no) return no;
  const q = new URL(req.url).searchParams;
  const language = q.get("language");
  const mode = q.get("mode") ?? "name";
  if (!isLanguage(language) || (mode !== "name" && mode !== "swap")) return fail("bad_request", 400);
  if (mode === "swap") {
    const lines = liveLines(language).map((l) => ({ id: l.id, draft: !l.reviewer, words: l.words.map((w) => ({ text: w.text, roman: w.roman, swap: !!w.item })) }));
    return Response.json({ items: lines }, { headers: { "Cache-Control": "no-store" } });
  }
  const items = liveItems(language)
    .map((i) => [Math.random(), { id: i.id, difficulty: i.difficulty, draft: !i.reviewer }] as const)
    .sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
