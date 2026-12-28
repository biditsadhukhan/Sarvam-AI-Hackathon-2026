import { makeClear } from "@/lib/explain/agent";
import { takes, wordsFor, type Step } from "@/lib/explain/draft";
import { isListener } from "@/lib/explain/find";
import { isLanguage, LANGUAGES } from "@/lib/game/languages";
import { LONGEST } from "@/lib/message/text";
import { fail, guard, readJson } from "@/lib/server";

export const maxDuration = 60;
/** No new round is begun after this long, so that the last one can end in time. */
const LAST_ROUND_MS = 30_000;

/** The agent at work on one message, each step sent as it happens: one JSON object a line. The message goes to Sarvam and is never stored. */
export async function POST(req: Request) {
  const no = guard(req, "clear");
  if (no) return no;
  const body = await readJson(req), language = body?.language, listener = body?.listener, text = String(body?.text ?? "").normalize("NFC").trim();
  if (!isLanguage(language) || !isListener(listener) || !wordsFor(listener) || !text || text.length > LONGEST || !takes(text, LANGUAGES[language].letters)) return fail("bad_request", 400);
  let gone = false;
  const stream = new ReadableStream<Uint8Array>({
    async start(to) {
      const coder = new TextEncoder(), tell = (step: Step) => { if (!gone) try { to.enqueue(coder.encode(`${JSON.stringify(step)}\n`)); } catch { gone = true; } };
      try { await makeClear(text, language, listener, tell, Date.now() + LAST_ROUND_MS, () => gone); }
      catch (e) { tell({ step: "failed", error: /busy|429/.test((e as Error).message) ? "busy" : "sarvam" }); }
      if (!gone) try { to.close(); } catch {}
    },
    cancel() { gone = true; }, // whoever closes the page stops the work too
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } });
}
