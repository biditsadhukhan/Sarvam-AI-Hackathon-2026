import "server-only";
import { APP_NAME } from "@/lib/brand";
import { TOOLS, Wrong } from "./tools";

/**
 * The Model Context Protocol, as much of it as three tools need: one JSON message in, one out, no sessions and no stream.
 * https://modelcontextprotocol.io/specification/2025-11-25
 */
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const speaks = (version: string | null) => !version || VERSIONS.includes(version);

const INSTRUCTIONS = `${APP_NAME} helps people write messages that listeners in India understand, in ten Indian languages.
To make a message simpler: 1. put_in_language if it is English. 2. find_hard_words for the listener. 3. Reword it yourself with the easier words, in short sentences; never change a number, a dose, a name or a condition. 4. compare_versions with the very first message, even if that was English, and put back what may be lost. 5. Show the new version with its English meaning, and ask a person to check it before it is used.
Never send a patient's name, phone number or prescription. This is not medical advice.`;

type Id = string | number;
const reply = (id: Id, result: object) => ({ jsonrpc: "2.0", id, result });
const refuse = (id: Id | null, code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
const said = (text: string) => ({ content: [{ type: "text", text }] });

/** The answer to one message, or null for a note that wants none. `busy` is asked before a tool is used. */
export async function answer(message: unknown, busy: () => boolean): Promise<object | null> {
  const m = message as { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown> } | null;
  if (!m || typeof m !== "object" || Array.isArray(m) || m.jsonrpc !== "2.0") return refuse(null, -32600, "Invalid request");
  if (typeof m.method !== "string") return "result" in m || "error" in m ? null : refuse(null, -32600, "Invalid request");
  if (m.id === undefined) return null;
  if (typeof m.id !== "string" && typeof m.id !== "number") return refuse(null, -32600, "Invalid request");
  const id = m.id, params = m.params ?? {};
  switch (m.method) {
    case "initialize": return reply(id, { protocolVersion: VERSIONS.find((v) => v === params.protocolVersion) ?? VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: "akshara", title: APP_NAME, version: "1.0.0" }, instructions: INSTRUCTIONS });
    case "ping": return reply(id, {});
    case "tools/list": return reply(id, { tools: Object.entries(TOOLS).map(([name, { title, description, inputSchema }]) => ({ name, title, description, inputSchema, annotations: { title, readOnlyHint: true, openWorldHint: false } })) });
    case "tools/call": {
      const name = String(params.name), tool = Object.hasOwn(TOOLS, name) ? TOOLS[name] : null;
      if (!tool) return refuse(id, -32602, `Unknown tool: ${name.slice(0, 80)}`);
      if (busy()) return reply(id, { ...said("Too many calls for now. Wait a few minutes and try again."), isError: true });
      try {
        const out = await tool.run((params.arguments ?? {}) as Record<string, unknown>);
        return reply(id, { ...said(JSON.stringify(out)), structuredContent: out });
      } catch (e) {
        if (!(e instanceof Wrong)) console.error("connector", name, (e as Error).message);
        const why = e instanceof Wrong ? e.message : /busy|429/.test((e as Error).message) ? "Sarvam is busy. Wait a minute and try again." : "The check did not work this time. Try again; do not treat this as a result.";
        return reply(id, { ...said(why), isError: true });
      }
    }
    default: return refuse(id, -32601, "Method not found");
  }
}
