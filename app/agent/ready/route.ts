import { careful, doubts, linesInEnglish } from "@/lib/agent/translate";
import { MOST_POINTS } from "@/lib/explain/link";
import { isLanguage } from "@/lib/game/languages";
import { english, LONGEST, sentences } from "@/lib/message/text";
import { fail, guard, readJson } from "@/lib/server";

export const maxDuration = 60;

/**
 * Two steps before a message goes to the agent. `text`: an English message, put into the language with a check of its meaning. `lines`: each line in English for the sender to read, and with `original`
 * the English sentences that the lines may not say in the same way. All of it goes to Sarvam, and nothing is kept.
 */
export async function POST(req: Request) {
  const no = guard(req, "ready");
  if (no) return no;
  const body = await readJson(req), language = body?.language, text = body?.text, lines = body?.lines, original = body?.original ?? "";
  if (!isLanguage(language)) return fail("bad_request", 400);
  try {
    if (typeof text === "string") return text.length <= LONGEST && english(text) ? Response.json(await careful(text.trim(), language)) : fail("bad_request", 400);
    if (!Array.isArray(lines) || !lines.length || lines.length > MOST_POINTS || !lines.every((x) => typeof x === "string" && x.trim()) || lines.join(" ").length > LONGEST || typeof original !== "string" || original.length > LONGEST) return fail("bad_request", 400);
    const [inEnglish, doubt] = await Promise.all([linesInEnglish(lines, language), original ? doubts(sentences(original), lines.join(" "), language) : []]);
    return Response.json({ english: inEnglish, doubt });
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
