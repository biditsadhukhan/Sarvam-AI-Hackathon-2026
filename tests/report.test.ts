import assert from "node:assert/strict";
import test from "node:test";
import type { Item } from "@/lib/game/judge";
import { cuts } from "@/lib/game/pieces";
import { join, purity, report } from "@/lib/game/report";

const item = (id: string, native: string, borrowed: string[]): Item => ({ id, difficulty: "easy", native: [{ text: native, roman: id }], borrowed, reviewer: null });
const items = [item("phone", "মুঠোফোন", ["মোবাইল", "ফোন", "mobile", "phone"]), item("chair", "কেদারা", ["চেয়ার", "chair"])];

test("borrowed words are counted in both scripts, and native ones are left alone", () => {
  const r = report(items, "আমি চেয়ারে বসে phone দেখছি, আর office এর কাজ করছি। মুঠো ফোন আর কেদারা 2 টো।");
  assert.deepEqual(r.known.map((k) => [k.id, k.said, k.times]), [["chair", "চেয়ারে", 1], ["phone", "phone", 1]]);
  assert.deepEqual(r.other, [{ said: "office", times: 1 }]);
  assert.equal(r.words, 15);
  assert.equal(purity(r), 80);
});
test("no percentage for 10 words or fewer", () => {
  assert.equal(purity(report(items, "এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ")), null);
  assert.equal(purity(report(items, "এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো")), 100);
  assert.equal(purity(report(items, "")), null);
});
test("pieces of a recording add up", () => {
  const r = join([report(items, "phone টা দাও"), report(items, ""), report(items, "আমার ফোন office এ")]);
  assert.deepEqual([r.words, r.known.length, r.known[0].times, r.other.length, r.transcript], [7, 1, 2, 1, "phone টা দাও আমার ফোন office এ"]);
});
test("long sound is cut at quiet points into pieces of 25 seconds at most", () => {
  const s = (n: number) => n * 16_000;
  assert.deepEqual(cuts(new Float32Array(s(10)).fill(0.5)), [0, s(10)]);
  const sound = new Float32Array(s(60)).fill(0.5).fill(0, s(22), s(22.4));
  const at = cuts(sound);
  assert.ok(at[1] >= s(22) && at[1] <= s(22.4));
  assert.equal(at.at(-1), s(60));
  for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1] && at[i] - at[i - 1] <= s(25));
});
