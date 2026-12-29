import { readBody } from "@/lib/server";
import { LONGEST } from "@/lib/message/text";

/**
 * A message shared from another app on the phone, such as WhatsApp (share_target in app/manifest.ts). The phone posts it, so it stands in no log, and it goes straight on after the #, which no
 * browser sends to a server. Nothing is kept, and nothing is asked of Sarvam yet.
 */
export async function POST(req: Request) {
  let text = "";
  try {
    const raw = await readBody(req, 40_000), form = await new Response(new Uint8Array(raw!), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData();
    text = ["title", "text", "url"].map((k) => String(form.get(k) ?? "").trim()).filter(Boolean).filter((x, i, all) => !all.some((y, k) => k !== i && y.includes(x) && (y !== x || k < i))).join("\n").slice(0, LONGEST);
  } catch {}
  return new Response(null, { status: 303, headers: { Location: `/agent${text ? `#say=${encodeURIComponent(text)}` : ""}`, "Cache-Control": "no-store" } });
}
/** Someone who types this address, or loads it again. */
export function GET() { return new Response(null, { status: 303, headers: { Location: "/agent" } }); }
