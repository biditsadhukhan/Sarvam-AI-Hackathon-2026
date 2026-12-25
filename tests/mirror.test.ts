import assert from "node:assert/strict";
import test from "node:test";
import type { Item } from "@/lib/game/judge";
import LOANS from "@/data/loans.json";
import { LANGUAGE_LIST } from "@/lib/game/languages";
import { loan, older } from "@/lib/mirror/loans";
import { count, excerpt, loans, same, settle, split, stem, trace, type Label, type Word } from "@/lib/mirror/read";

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
  assert.equal(kinds(settle(said, [], votes("BEEBBEEX"), votes("BEBNBNNX"), "bn")), "nlussluu");
  assert.equal(kinds(settle(said, [], votes("BEEBBEEX"), new Map(), "bn")), "uuuusllu");
});
test("the word bank overrules the models", () => {
  const out = settle(split("মুঠো phone আর chair-এ চেয়ারে ফোনটা", "bn"), items, votes("BEBBBB"), votes("BEBBBB"), "bn");
  assert.equal(kinds(out), "nnnlll");
  assert.equal(out[3].swap?.text, "আসন");
});
test("counts leave out names and unsure words, and need more than 10 words", () => {
  const make = (s: string) => [...s].map((c, i): Word => ({ text: `w${i}`, kind: ({ n: "native", l: "loan", u: "unsure", s: "skip" } as const)[c as "n"] }));
  assert.deepEqual(count(make("nnnnnnnnnlllussss")), { native: 9, loans: 3, unsure: 1, percent: 75 });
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
  assert.deepEqual(loans([w("Office", "loan"), w("office-এ", "loan", "x")]).map((e) => [e.said, e.times, e.swap?.text]), [["Office", 2, "x"]]);
  const long = [...Array.from({ length: 50 }, () => w("ক")), w("bus", "loan", "x"), w("ক"), w("late", "loan", "y")];
  const part = excerpt(long, 10);
  assert.equal(part.length, 10);
  assert.equal(part.filter((x) => x.swap).length, 2);
});
test("Prism alone cannot make a Bengali-script word a name", () => {
  assert.equal(kinds(settle(split("দিদি সুমন", "bn"), [], votes("NB"), votes("BN"), "bn")), "ns");
});
test("older loans are known from the list, with where they came from and an older word", () => {
  const out = settle(split("দোকানে চারজন চা খাচ্ছে, জানালাটা খোলা, দরকার নেই", "bn"), [], votes("BBBBBBBB"), votes("BBBBBBBB"), "bn");
  assert.deepEqual(out.map((w) => w.from ?? "-"), ["fa", "-", "xx", "-", "pt", "-", "fa", "-"]);
  assert.equal(out[4].swap?.text, "বাতায়ন");
  assert.equal(loan("চার", "bn"), undefined);
  assert.equal(older({ text: "দেরি", roman: "deri" }, "bn")?.text, "বিলম্ব");
  assert.equal(older({ text: "মেজ", roman: "mej" }, "bn"), undefined);
});
test("an origin counts only when both models give it", () => {
  const w = (text: string): Word => ({ text, kind: "native" });
  const out = trace([w("ক,"), w("খ"), w("গ")], ["ক", "খ", "গ"], new Map([[0, "fa"], [1, "fa"]]), new Map([[0, "fa"], [1, "pt"], [2, "fa"]]));
  assert.deepEqual(out.map((x) => x.kind), ["loan", "native", "native"]);
});
test("no word on the list is offered as the native word for another", () => {
  for (const l of LANGUAGE_LIST) for (const x of LOANS[l] as { text: string; native?: { text: string; roman: string } }[]) if (x.native) assert.ok(!loan(x.native.text, l), `${l} ${x.text} → ${x.native.text}`);
});
