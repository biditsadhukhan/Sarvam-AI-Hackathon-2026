import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nod } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { ROUNDS, saidTo } from "@/lib/quick";

test("in the quick test one of three understood, and only she was told without hard words", () => {
  assert.equal(ROUNDS.length, 3);
  assert.deepEqual(ROUNDS.filter((r) => r.got).map((r) => r.who), ["grandmother"]);
  for (const l of LANGUAGE_LIST) for (const r of ROUNDS) assert.equal(saidTo(l, r).some((w) => w.to), !r.got, `${l} ${r.who}`);
});
test("the quick test is in every language, and is the one shown as its translation", () => {
  for (const l of LANGUAGE_LIST) {
    const m = JSON.parse(readFileSync(`messages/${l}.json`, "utf8")), own = new RegExp(`[${LANGUAGES[l].letters}]`);
    for (const r of ROUNDS) {
      const said = saidTo(l, r).map((w) => w.text).join(" ");
      assert.match(said, own); assert.doesNotMatch(said, /[[\]=]/);
      assert.equal(m[r.english], said, `${l} ${r.who}`);
      assert.equal(m[r.thinks], r.thought[l].normalize("NFC"), `${l} ${r.who}`);
      assert.equal(!!r.then, !r.got, "whoever did not understand can be helped, and then thinks something else");
      if (r.then) { assert.match(r.then.thought[l], own); assert.equal(m[r.then.thinks], r.then.thought[l].normalize("NFC"), `${l} ${r.who}`); }
    }
    assert.equal(m["Yes, yes, all right."], nod(l).normalize("NFC"), l);
  }
});
