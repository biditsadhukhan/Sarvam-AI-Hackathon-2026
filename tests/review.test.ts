import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { apply, better, print, readReview, type Words } from "@/lib/review";

const words = (): Words => ({ hi: [
  { hard: ["औषधि"], easy: { text: "दवा", roman: "dava" }, reviewer: null }, { hard: ["सेवन"], easy: { text: "खाना", roman: "khana" }, reviewer: null }, { hard: ["ज्वर"], easy: { text: "बुखार", roman: "bukhar" }, reviewer: null }] });
const review = (answers: unknown[]) => readReview(JSON.stringify({ reviewer: " Asha ", language: "hi", answers }));

test("only what a reviewer called right or corrected gets their name", () => {
  const { words: now, done, left } = apply(words(), "health", review([
    { list: "health", hard: "औषधि", was: "दवा", verdict: "right" }, { list: "health", hard: "सेवन", was: "खाना", verdict: "changed", easy: { text: "लेना", roman: "lena" } },
    { list: "health", hard: "ज्वर", was: "बुखार", verdict: "wrong", note: "no" }, { list: "insurance", hard: "ज्वर", was: "बुखार", verdict: "right" }]));
  assert.deepEqual(now.hi!.map((e) => [e.easy.text, e.reviewer]), [["दवा", "Asha"], ["लेना", "Asha"], ["बुखार", null]]);
  assert.deepEqual([done.length, left.length], [2, 1]);
});
test("an answer about a word that has changed since, or an unusable correction, is not used", () => {
  const { words: now, left } = apply(words(), "health", review([{ list: "health", hard: "औषधि", was: "गोली", verdict: "right" }, { list: "health", hard: "सेवन", was: "खाना", verdict: "changed", easy: { text: "2 बार", roman: "do baar" } }]));
  assert.ok(now.hi!.every((e) => e.reviewer === null) && left.length === 2);
  assert.equal(better({ text: "medicine", roman: "medicine" }, "hi"), null);
});
test("a file without a name or from elsewhere is refused", () => {
  assert.throws(() => readReview('{"reviewer":" ","language":"hi","answers":[]}'));
  assert.throws(() => readReview('{"reviewer":"Asha","language":"xx","answers":[]}'));
});
test("the lists are written back just as they are kept", () => {
  for (const f of ["health", "insurance"]) { const s = readFileSync(`data/${f}-words.json`, "utf8").replace(/\r\n/g, "\n"); assert.equal(print(JSON.parse(s)), s); }
});
