import { answer, speaks } from "@/lib/connector/mcp";
import { fail, guardKey, overConnector, readBody } from "@/lib/server";

export const maxDuration = 60;

/** The connector for Indus Cowork and other agent apps, over MCP. Only for who holds CONNECTOR_KEY. Texts go to Sarvam and are never stored. */
export async function POST(req: Request) {
  const no = guardKey(req);
  if (no) return no;
  if (!speaks(req.headers.get("mcp-protocol-version"))) return fail("bad_version", 400);
  let message: unknown;
  try { message = JSON.parse((await readBody(req, 40_000))?.toString("utf8") ?? ""); }
  catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 }); }
  const out = await answer(message, overConnector);
  return out ? Response.json(out, { status: "id" in out && out.id === null ? 400 : 200, headers: { "Cache-Control": "no-store" } }) : new Response(null, { status: 202 });
}

/** No stream to listen to, and no session to end. */
const none = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
export { none as GET, none as DELETE };
