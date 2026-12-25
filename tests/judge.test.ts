import assert from "node:assert/strict";
import test from "node:test";
import bank from "@/data/game-words.json";
import { judge, points, type Item } from "@/lib/game/judge";

const items = bank.bn as Item[];
const get = (id: string) => items.find((i) => i.id === id)!;
const right = (id: string, said: string) => judge(get(id), said).right;

test("native words count in a sentence, with endings, spelling variants and split words", () => {
  for (const [id, said] of [["chair", "কেদারা।"], ["chair", "এটা একটা কেদারাটা"], ["phone", "মুঠো ফোন"], ["phone", "মুঠোফোনের"], ["clock", "ঘড়ি"], ["clock", "ঘরি"],
    ["newspaper", "এটা খবরের কাগজ"], ["aeroplane", "উড়ো জাহাজ"], ["television", "দুরদর্শন"], ["calendar", "দিনপঞ্জী"], ["chair", "Kedara"]] as const)
    assert.ok(right(id, said), `${id}: ${said}`);
});
test("borrowed words, silence and near misses do not count", () => {
  for (const [id, said] of [["chair", "চেয়ার"], ["chair", "chair"], ["phone", "ফোন"], ["phone", "mobile phone"], ["light", "আলু"], ["pen", "কলমদানি"], ["pen", ""], ["pen", "না"]] as const)
    assert.ok(!right(id, said), `${id}: ${said}`);
});
test("borrowed words are caught, but not inside a native one", () => {
  assert.deepEqual(judge(get("chair"), "এটা chair").borrowed, ["chair"]);
  assert.deepEqual(judge(get("phone"), "মুঠো ফোন").borrowed, []);
  assert.deepEqual(judge(get("chair"), "চেয়ার না কেদারা"), { right: true, borrowed: ["চেয়ার"] });
});
test("points follow the difficulty, with at most 20 for speed", () => {
  assert.equal(points(get("pen"), true, 0), 120);
  assert.equal(points(get("bag"), true, 5000), 160);
  assert.equal(points(get("chair"), true, 99999), 200);
  assert.equal(points(get("chair"), true, NaN), 200);
  assert.equal(points(get("pen"), true, -5000), 120);
  assert.equal(points(get("pen"), false, 0), 0);
});
test("the word bank is sound: every native form scores and every borrowed form does not", () => {
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  for (const i of items) {
    assert.ok(i.native.length && i.borrowed.length && i.native.length + i.borrowed.length <= 50, i.id);
    for (const f of i.native) { assert.ok(right(i.id, f.text), f.text); assert.ok(right(i.id, f.roman), f.roman); }
    for (const b of i.borrowed) assert.deepEqual([judge(i, b).right, judge(i, b).borrowed.length > 0], [false, true], `${i.id}: ${b}`);
  }
});
