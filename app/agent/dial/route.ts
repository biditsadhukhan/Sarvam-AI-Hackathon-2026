import { canCall, decent, dial, mobile, outcome, rightCode } from "@/lib/agent/phone";
import { doneLink, open, phone } from "@/lib/explain/link";
import { fail, guard, readJson } from "@/lib/server";

export const maxDuration = 60;

/** Has the agent ring a phone, or tells how a call went (`?result`). Only with the owner's code: a call costs money, and a phone rings somewhere. The number goes to Sarvam and is not kept here. */
export async function POST(req: Request) {
  const result = new URL(req.url).searchParams.has("result"), no = guard(req, result ? "dialled" : "dial"); // asking how it went is cheap, and happens again and again
  if (no) return no;
  if (!canCall()) return fail("not_set_up", 503);
  const body = await readJson(req), it = open(String(body?.ask ?? ""));
  if (!rightCode(body?.code)) return fail("bad_code", 401);
  if (!it || !("ask" in it)) return fail("bad_request", 400);
  try {
    if (result) {
      const out = await outcome(it.ask, String(body?.id ?? ""));
      return Response.json(out.state === "done" ? { state: "done", link: doneLink(out.done) } : out);
    }
    const to = phone(String(body?.number ?? ""));
    if (!mobile(to)) return fail("bad_number", 400);
    if (!decent()) return fail("too_late", 409);
    return Response.json({ id: await dial(it.ask, to) });
  } catch (e) { return /429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
