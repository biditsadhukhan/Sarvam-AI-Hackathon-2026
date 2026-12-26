import assert from "node:assert/strict";
import { test } from "node:test";
import { score, TASKS, verdict } from "@/lib/challenge/score";
import type { Word } from "@/lib/mirror/read";

const say = (n: number, kind: Word["kind"], swap?: Word["swap"], from: Word["from"] = "en") => Array.from({ length: n }, (_, i) => ({ text: `${kind}${String.fromCharCode(97 + i % 26)}`, kind, ...(kind === "loan" ? { from } : {}), ...(swap ? { swap } : {}) })) as Word[];
const own = { text: "কেদারা", roman: "kedara", bank: false };

test("speaking only the language earns everything", () => assert.equal(score(say(26, "native")).score, 100));
test("a borrowed word nobody can replace is free, and one with a word of its own is not", () => {
  assert.equal(score([...say(26, "native"), ...say(5, "loan")]).score, 100);
  assert.equal(score([...say(20, "native"), ...say(6, "loan", own, "fa")]).score, 100); // দোকান, from Persian
  const mixed = score([...say(24, "native"), ...say(6, "loan", own)]);
  assert.ok(mixed.score > 50 && mixed.score < 80 && mixed.missed === 6);
});
test("saying little, or one word again and again, earns little", () => {
  assert.ok(score(say(5, "native")).score <= 20 && score(say(5, "native")).short);
  assert.ok(score(Array.from({ length: 60 }, () => say(1, "native")[0])).score <= 4);
  assert.equal(score([]).score, 0);
});
test("every score has a verdict, and every task its own id", () => {
  for (let n = 0; n <= 100; n++) assert.ok(verdict(n));
  assert.equal(new Set(TASKS.map((x) => x.id)).size, TASKS.length);
});
