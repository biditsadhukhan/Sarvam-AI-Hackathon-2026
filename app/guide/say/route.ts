import { isLanguage, isScreens } from "@/lib/game/languages";
import { speak } from "@/lib/guide/ask";
import { isSaying, isTopic, SAYINGS, TOPICS } from "@/lib/guide/topics";
import { fail, guard, readJson } from "@/lib/server";

/** The voice of the guide. It takes the name of a topic or a saying, never a free text. */
export async function POST(req: Request) {
  const no = guard(req, "guide");
  if (no) return no;
  const body = await readJson(req), { say, screens, language } = body ?? {};
  const text = isTopic(say) ? TOPICS[say].body : isSaying(say) ? SAYINGS[say] : null;
  if (!text || !isScreens(screens) || !isLanguage(language)) return fail("bad_request", 400);
  try {
    return new Response(new Uint8Array(await speak(text, screens, language)), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
