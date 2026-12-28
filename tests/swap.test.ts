import assert from "node:assert/strict";
import { test } from "node:test";
import { moodAt, turn } from "@/components/Swap";

test("a touched word is turned, and turned back when it is touched again", () => {
  assert.deepEqual(turn([], 3), [3]);
  assert.deepEqual(turn([3], 5), [3, 5]);
  assert.deepEqual(turn([3, 5], 3), [5]);
});
test("the face follows how many hard words are left", () => {
  assert.equal(moodAt(0, 3), "puzzled");
  assert.equal(moodAt(2, 3), "listening");
  assert.equal(moodAt(3, 3), "glad");
  assert.equal(moodAt(0, 0), "glad");
});
