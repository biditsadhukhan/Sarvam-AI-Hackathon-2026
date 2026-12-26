import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { guard } from "@/lib/server";
import { VISITOR } from "@/lib/visitor";
import { config } from "@/proxy";

process.env.SARVAM_API_KEY ??= "test"; // guard only looks whether there is one
const call = (route: Parameters<typeof guard>[1], ip: string, id?: string) =>
  guard(new Request("https://a.test/x", { method: "POST", headers: { origin: "https://a.test", host: "a.test", "x-real-ip": ip, ...(id ? { cookie: `other=1; ${VISITOR}=${id}` } : {}) } }), route)?.status ?? 200;
const times = (n: number, f: () => number) => Array.from({ length: n }, f).filter((s) => s === 200).length;

test("one browser has its own allowance, and does not use up that of others on the same Wi-Fi", () => {
  const a = randomUUID();
  assert.equal(times(50, () => call("explain", "1.1.1.1", a)), 40);
  for (let i = 0; i < 8; i++) { const b = randomUUID(); assert.equal(times(10, () => call("explain", "1.1.1.1", b)), 10); }
});
test("throwing the number away does not get past the limit of the address", () => {
  assert.equal(times(500, () => call("say", "2.2.2.2", randomUUID())), 500);
  assert.equal(times(500, () => call("say", "2.2.2.2", randomUUID())), 400);
});
test("without a number, or with a made-up one, the allowance is shared", () => {
  assert.equal(times(20, () => call("read", "3.3.3.3")) + times(20, () => call("read", "3.3.3.3", "x")), 30);
});
test("logging in is limited by address alone", () => { assert.equal(times(60, () => call("account", "4.4.4.4", randomUUID())), 40); });
test("the number is given under the name that is read", () => { assert.equal(config.matcher[0].missing[0].key, VISITOR); });
