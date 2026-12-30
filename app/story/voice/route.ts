import { isLanguage } from "@/lib/game/languages";
import { fail, guard, readJson } from "@/lib/server";
import { clean } from "@/lib/story/parts";
import { perform } from "@/lib/story/write";

export const maxDuration = 60;

/** One line of a family's own story, performed. `X-Acted: 0` when the acting voice was busy and the plain voice read it, so the app does not keep that one. */
export async function POST(req: Request) {
  const no = guard(req, "perform");
  if (no) return no;
  const body = await readJson(req), language = body?.language;
  if (!isLanguage(language)) return fail("bad_request", 400);
  const part = clean(body?.part, language);
  if (!part) return fail("bad_line", 400);
  try {
    const { audio, acted } = await perform(part, language);
    return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-Acted": acted ? "1" : "0" } });
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
