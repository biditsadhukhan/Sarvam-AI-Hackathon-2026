import assert from "node:assert/strict";
import test from "node:test";
import { entries, LINE, listed, lost, merge, once, proposed, split } from "@/lib/explain/find";
import { LANGUAGES } from "@/lib/game/languages";

const HI = LANGUAGES.hi.letters;
test("the list finds formal and English words, whole phrases first", () => {
  const got = listed(split("उच्च रक्तचाप है, loose motion भी। High blood pressure", "hi"), "hi");
  assert.deepEqual(got.map((h) => [h.said, h.easy?.text]), [["उच्च रक्तचाप", "हाई बीपी"], ["loose motion", "दस्त"], ["High blood pressure", "हाई बीपी"]]);
  assert.ok(got.every((h) => h.by !== "ai")); // "person" once someone has checked the entry
});
test("a Bengali ending does not hide a word, and a short word needs to match whole", () => {
  assert.deepEqual(listed(split("উচ্চ রক্তচাপের রোগী", "bn"), "bn").map((h) => h.said), ["উচ্চ রক্তচাপের"]);
  assert.deepEqual(listed(split("infection এর ভয়", "bn"), "bn").length, 1);
  assert.deepEqual(listed(split("মলম লাগান", "bn"), "bn"), []);
});
test("numbers, and words next to them, are never touched", () => {
  const words = split("Amlodipine 5 mg रोज़ औषधि लीजिए", "hi");
  assert.deepEqual(proposed("1 | दवा | dava\n2 | दस | das\n3 | गोली | goli\n5 | दवा | dava", words, HI).map((h) => h.said), ["औषधि"]);
});
test("only lines that point at the words, in the language's letters, are kept", () => {
  const words = split("इस biopsy और doctor से परामर्श करें", "hi");
  const got = proposed("none\n2 | meat test | meat\n4 | वैद्य | vaidya\n6 | सलाह | salah\n9 | क | ka\n1-6 | सब | sab", words, HI);
  assert.deepEqual(got.map((h) => [h.said, h.easy?.text]), [["biopsy", undefined], ["परामर्श", "सलाह"]]);
});
test("a word repeated after its number is the same answer, and one that is not the word of that number is left out", () => {
  const words = split("কাল heavy rain-এর warning আছে", "bn"), BN = LANGUAGES.bn.letters;
  const got = proposed("2 heavy | ভারী | bhari\n3 rain-এর | বৃষ্টির | brishtir\n1 warning | সতর্কতা | sotorkota", words, BN, true);
  assert.deepEqual(got.map((h) => [h.said, h.easy?.text]), [["heavy", "ভারী"], ["rain-এর", "বৃষ্টির"]]);
  assert.ok(LINE.test("2 heavy | ভারী | bhari") && LINE.test("2-3 | ভারী | bhari") && !LINE.test("none") && !LINE.test("heavy | ভারী"));
});
test("for news only English words count, also everyday ones", () => {
  const words = split("hospital में उच्च जाँच", "hi");
  assert.deepEqual(proposed("1 | अस्पताल | aspatal\n3 | ऊँची | oonchi", words, HI, true).map((h) => h.said), ["hospital"]);
});
test("our list wins over the model, and repeats are one entry", () => {
  const words = split("औषधि लें, औषधि", "hi"), own = listed(words, "hi");
  assert.deepEqual(merge(own, proposed("1 | गोली | goli\n2 | खाएँ | khaen", words, HI)).map((h) => [h.said, h.by]), [["औषधि", "list"], ["लें", "ai"], ["औषधि", "list"]]);
  assert.equal(once(own).length, 1);
});
test("policy terms are found on the insurance list only", () => {
  const words = split("Pre-existing diseases का waiting period, और premium", "hi");
  assert.deepEqual(listed(words, "hi", "insurance").map((h) => h.said), ["Pre-existing diseases", "waiting period", "premium"]);
  assert.deepEqual(listed(words, "hi"), []);
});
test("a number that goes missing is noticed, in any script", () => {
  assert.deepEqual(lost("5 लाख, 1,500 रुपये, २ साल, 5 लाख", "1500 रुपये, 2 साल"), ["5"]);
  assert.deepEqual(lost("৫ mg", "5 mg"), []);
});
test("no easier word on the list is itself on the list as hard", () => {
  for (const list of ["health", "insurance"] as const) for (const l of ["hi", "bn", "ml"] as const) for (const e of entries(l, list)) {
    assert.ok(new RegExp(`[${LANGUAGES[l].letters}]`).test(e.easy.text) && /[a-z]/i.test(e.easy.roman), e.easy.text);
    assert.deepEqual(listed(split(e.easy.text, l), l, list), [], e.easy.text);
  }
});
