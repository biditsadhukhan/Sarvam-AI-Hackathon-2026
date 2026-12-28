import assert from "node:assert/strict";
import { test } from "node:test";
import { backLink, open, toldLink, words, type Told } from "@/lib/explain/link";
import { example, LESSONS } from "@/lib/explain/topics";
import { LANGUAGE_LIST } from "@/lib/game/languages";

const told = (over: Partial<Told> = {}): Told => ({ language: "hi", ...LESSONS[0], said: [true, false, true], text: "रोज़ दवा लें। BP नापने “फिर” आएं — ठीक?", ...over });

test("a message comes out of its link as it went in, in every language", () => {
  for (const language of LANGUAGE_LIST) for (const lesson of LESSONS) {
    const text = (example(language, lesson.listener)?.formal ?? "abc").normalize("NFC"), x = told({ language, ...lesson, text });
    assert.deepEqual(open(`#${toldLink(x)}`), { told: x });
  }
  assert.deepEqual(open(toldLink(told())), { told: told() });
});
test("an answer keeps what came across, with or without its English", () => {
  for (const english of [null, "I take the medicine."]) { const x = { ...told(), got: [false, true, true], english }; assert.deepEqual(open(backLink(x)), { back: x }); }
});
test("a link is safe to send: only plain letters, and shorter than UTF-8 would be", () => {
  const text = "उच्च रक्तचाप ".repeat(60).trim(), link = toldLink(told({ text }));
  assert.match(link, /^[\w.-]+$/);
  assert.ok(link.length < text.length * 1.5, `${link.length} for ${text.length}`);
});
test("a link that was cut off, changed or made up opens nothing", () => {
  const link = toldLink(told());
  for (let n = 1; n < 12; n++) assert.equal(open(link.slice(0, -n)), null);
  for (const bad of ["", "#", "hi.patient.bp.5", link.replace("bp", "ors"), link.replace("hi.", "xx."), link.replace("patient", "news"), link.replace(".5.", ".7."), "hi.patient.nothing.1.AAAA", "%%%.a.b.1.c"]) assert.equal(open(bad), null, bad);
  assert.equal(open(toldLink(told({ text: "क".repeat(901) }))), null);
});
test("an answer without words is not judged", () => {
  for (const none of ["", "  ", "???? ??? ??, ???", "...", "123", "👍"]) assert.equal(words(none), false, none);
  for (const some of ["हाँ", "রোজ ওষুধ", "roz dawa"]) assert.equal(words(some), true, some);
});
