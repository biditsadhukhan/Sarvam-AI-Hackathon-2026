import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { nod, topic } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { linesOf, ROUNDS, saidTo, spoken } from "@/lib/quick";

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
test("every line of the story has its recording, and what stands under it is its translation", () => {
  for (const l of LANGUAGE_LIST) {
    const m = JSON.parse(readFileSync(`messages/${l}.json`, "utf8")), lines = ROUNDS.flatMap((r) => (["told", "guessed", "clear"] as const).flatMap((at) => linesOf(l, r, at)));
    for (const x of lines) assert.equal(m[x.english], x.text.normalize("NFC"), `${l} ${x.id}`);
    for (const x of spoken(l)) assert.ok(existsSync(`public${x.file}`), x.file);
  }
});
test("each story is how one real lesson ends, decided by one of that lesson's points", () => {
  for (const r of ROUNDS) {
    assert.ok(topic(r.lesson.id, r.who)?.points[r.lesson.point], `${r.who} ${r.lesson.id}`);
    assert.notEqual(r.does, r.fails);
  }
});
