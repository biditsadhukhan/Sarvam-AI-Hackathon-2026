import assert from "node:assert/strict";
import test from "node:test";
import type { Item } from "@/lib/game/judge";
import { count, english, excerpt, same, settle, split, stem, type Label, type Word } from "@/lib/mirror/read";

const items: Item[] = [
  { id: "phone", difficulty: "easy", native: [{ text: "মুঠোফোন", roman: "muthophone" }], borrowed: ["ফোন", "phone"], reviewer: null },
  { id: "chair", difficulty: "hard", native: [{ text: "কেদারা", roman: "kedara" }], borrowed: ["চেয়ার", "chair"], reviewer: null },
];
const votes = (s: string) => new Map([...s].map((l, i) => [i, l as Label]));
const kinds = (w: Word[]) => w.map((x) => x.kind[0]).join("");

test("an ending written apart joins the English word before it", () => {
  assert.deepEqual(split("আজ office এ bus টা, late। এ কে?", "bn"), ["আজ", "office-এ", "bus-টা,", "late।", "এ", "কে?"]);
  assert.equal(stem("office-এ,"), "office");
  assert.equal(stem("T-shirt-টা"), "T-shirt");
  assert.equal(stem("টেবিলে।"), "টেবিলে");
});
test("both models have to agree, and disagreement is unsure", () => {
  const said = split("আমি টেবিলে ক্লাস সুমন 10-টায় bus Netflix boss", "bn");
  assert.equal(kinds(settle(said, [], votes("BEEBBEEX"), votes("BEBNBNNX"))), "neusseuu");
  assert.equal(kinds(settle(said, [], votes("BEEBBEEX"), new Map())), "uuuusEEu".toLowerCase());
});
test("the word bank overrules the models", () => {
  const out = settle(split("মুঠো phone আর chair-এ চেয়ারে ফোনটা", "bn"), items, votes("BEBBBB"), votes("BEBBBB"));
  assert.equal(kinds(out), "nnneee");
  assert.equal(out[3].swap?.text, "কেদারা");
});
test("counts leave out names and unsure words, and need more than 10 words", () => {
  const make = (s: string) => [...s].map((c, i): Word => ({ text: `w${i}`, kind: ({ n: "native", e: "english", u: "unsure", s: "skip" } as const)[c as "n"] }));
  assert.deepEqual(count(make("nnnnnnnnneeeussss")), { native: 9, english: 3, unsure: 1, percent: 75 });
  assert.equal(count(make("nnnnnnnnnnuuss")).percent, null);
});
test("a word that is only the English one respelled is not a swap", () => {
  assert.ok(same("hospital", "hashpatal"));
  assert.ok(same("computer", "kompiutar"));
  assert.ok(!same("office", "karjaloy"));
  assert.ok(!same("late", "deri"));
});
test("repeats are one entry, and a long recording shows its richest part", () => {
  const w = (text: string, kind: Word["kind"] = "native", to?: string): Word => ({ text, kind, ...(to ? { swap: { text: to, roman: to, bank: false } } : {}) });
  assert.deepEqual(english([w("Office", "english"), w("office-এ", "english", "x")]).map((e) => [e.said, e.times, e.swap?.text]), [["Office", 2, "x"]]);
  const long = [...Array.from({ length: 50 }, () => w("ক")), w("bus", "english", "x"), w("ক"), w("late", "english", "y")];
  const part = excerpt(long, 10);
  assert.equal(part.length, 10);
  assert.equal(part.filter((x) => x.swap).length, 2);
});
test("Prism alone cannot make a Bengali-script word a name", () => {
  assert.equal(kinds(settle(split("দিদি সুমন", "bn"), [], votes("NB"), votes("BN"))), "ns");
});
