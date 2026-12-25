import { isLanguage } from "@/lib/game/languages";
import { same } from "@/lib/message/ask";
import { sentences } from "@/lib/message/text";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;
const MOST = 1800, MOST_SENTENCES = 20;

/** Shows two versions of a message in English and what the second may have lost. Both are passed to Sarvam and never stored. */
export async function POST(req: Request) {
  const no = guard(req, "same");
  if (no) return no;
  let body: { language?: unknown; before?: unknown; now?: unknown } | null = null;
  try { body = JSON.parse((await readBody(req, 20_000))?.toString("utf8") ?? ""); } catch {}
  const { language, before, now } = body ?? {};
  if (!isLanguage(language) || typeof before !== "string" || typeof now !== "string" || !before.trim() || !now.trim() || before.length > MOST || now.length > MOST) return fail("bad_request", 400);
  if (sentences(before).length > MOST_SENTENCES) return fail("too_many", 400);
  try { return Response.json(await same(before, now, language)); }
  catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
