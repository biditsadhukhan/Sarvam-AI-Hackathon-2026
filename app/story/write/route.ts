import { isLanguage } from "@/lib/game/languages";
import { fits, nfc } from "@/lib/letters";
import { fail, guard, readJson } from "@/lib/server";
import { write } from "@/lib/story/write";

export const maxDuration = 60;

/** {language, words, note} → the lines of a story for the parent to read. */
export async function POST(req: Request) {
  const no = guard(req, "story");
  if (no) return no;
  const body = await readJson(req), language = body?.language;
  if (!isLanguage(language)) return fail("bad_request", 400);
  const words = Array.isArray(body?.words) ? body.words.map((w) => nfc(String(w))) : [];
  if (words.length !== 2 || words[0] === words[1] || !words.every((w) => fits(words[0][0], w, language))) return fail("bad_words", 400);
  const note = nfc(String(body?.note ?? "")).replace(/\s+/g, " ").trim().slice(0, 400);
  try {
    const parts = await write(words, note, language);
    return parts ? Response.json({ parts }) : fail("no_story", 422);
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
