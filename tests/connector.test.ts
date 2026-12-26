import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "@/app/mcp/route";
import { answer } from "@/lib/connector/mcp";

const KEY = "k".repeat(32), free = () => false;
const call = (body: unknown, key?: string, headers = {}) => POST(new Request("https://app.test/mcp", { method: "POST", headers: { ...(key && { authorization: `Bearer ${key}` }), ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
const ask = (method: string, params?: object) => ({ jsonrpc: "2.0", id: 1, method, params });

test("the connector is off without a key, and shut to a wrong one", async () => {
  const { CONNECTOR_KEY, SARVAM_API_KEY } = process.env;
  try {
    process.env.SARVAM_API_KEY = "test";
    delete process.env.CONNECTOR_KEY;
    assert.equal((await call(ask("ping"), KEY)).status, 503);
    process.env.CONNECTOR_KEY = "short";
    assert.equal((await call(ask("ping"), "short")).status, 503);
    process.env.CONNECTOR_KEY = KEY;
    for (const k of [undefined, "wrong", `${KEY}x`]) assert.equal((await call(ask("tools/list"), k)).status, 401);
    assert.deepEqual(await (await call(ask("ping"), KEY)).json(), { jsonrpc: "2.0", id: 1, result: {} });
    assert.equal((await call("{", KEY)).status, 400);
    assert.equal((await call({ jsonrpc: "2.0", method: "notifications/initialized" }, KEY)).status, 202);
    assert.equal((await call(ask("ping"), KEY, { "mcp-protocol-version": "1999-01-01" })).status, 400);
  } finally {
    for (const [k, v] of Object.entries({ CONNECTOR_KEY, SARVAM_API_KEY })) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});

test("the connector says what an agent did wrong, before anything is sent to Sarvam", async () => {
  const use = async (name: string, args: object) => (await answer(ask("tools/call", { name, arguments: args }), free)) as { result: { isError?: boolean; content: { text: string }[] } };
  for (const [name, args, why] of [
    ["find_hard_words", { text: "Take one tablet", language: "hi", listener: "patient" }, /put_in_language/],
    ["find_hard_words", { text: "दवा लें", language: "fr", listener: "patient" }, /language/],
    ["find_hard_words", { text: "दवा लें", language: "hi", listener: "doctor" }, /listener/],
    ["find_hard_words", { text: "दवा ".repeat(160), language: "hi", listener: "patient" }, /160 words/],
    ["put_in_language", { text: "दवा लें", language: "hi" }, /English letters/],
    ["compare_versions", { before: "दवा लें। ".repeat(21), after: "दवा लें", language: "hi" }, /21 sentences/],
    ["compare_versions", { before: "", after: "दवा लें", language: "hi" }, /empty/],
  ] as const) {
    const { result } = await use(name, args);
    assert.ok(result.isError, name);
    assert.match(result.content[0].text, why);
  }
  assert.ok("error" in (await answer(ask("tools/call", { name: "toString" }), free))!);
  const full = await answer(ask("tools/call", { name: "put_in_language", arguments: { text: "hello", language: "hi" } }), () => true) as { result: { isError: boolean } };
  assert.ok(full.result.isError);
});
