import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hasPicture } from "@/components/Picture";
import alphabets from "@/data/alphabets.json";
import data from "@/data/letters.json";
import { LANGUAGE_LIST, LANGUAGES, nameIn } from "@/lib/game/languages";
import { repeated } from "@/lib/game/repeat";
import { ABC, findChoices, fits, GROUPS, mark, nameOf, phrase, wordsInNote } from "@/lib/letters";
import { fill } from "@/lib/messages";
import { loan, surprises } from "@/lib/mirror/loans";
import { split } from "@/lib/mirror/read";
import { example, native } from "@/lib/mirror/speech";

const parts = (s: string) => (s.match(/\{[^}]*\}/g) ?? []).sort().join();
const messages = (l: string): Record<string, string> => JSON.parse(readFileSync(`messages/${l}.json`, "utf8"));
const all = Object.keys(messages("bn"));
/** Old letters for sounds that only Sanskrit has, and letters that Unicode added for other languages. */
const UNTAUGHT: Record<string, string> = { hi: "ऌऍऎऒऩऱळऴ", mr: "ऌऍऎऒऩऱऴ", bn: "ঌ", te: "ఌఴ", ta: "ஶ", gu: "ઌ", kn: "ಌೠಱ", ml: "ഌഩ", od: "ଌଵ" };

for (const l of LANGUAGE_LIST) {
  const { alphabet, letters, starters } = ABC[l], own = new RegExp(`[${LANGUAGES[l].letters}]`);
  test(`${l}: the screens have every text, with its parts`, () => {
    const m = messages(l);
    assert.deepEqual(Object.keys(m).sort(), [...all].sort());
    for (const [en, text] of Object.entries(m)) assert.equal(parts(text), parts(en), text);
    for (const x of LANGUAGE_LIST) assert.ok(own.test(nameIn(l, x)), x);
  });
  test(`${l}: the first letters keep their own rule and have something to find`, () => {
    assert.ok(starters.length >= 5 && new Set(starters.map((s) => s.letter)).size === starters.length);
    for (const { letter, words } of starters) {
      assert.ok(words.length === 2 && words[0] !== words[1] && words.every((w) => fits(letter, w, l)), `${letter} ${words}`);
      for (const n of [2, 3]) assert.equal(new Set(findChoices(letter, [], n, l)).size, n);
      assert.ok(repeated("letter", [letter], letter) && repeated("word", [words[0]], phrase(words[0], l)));
    }
    for (const w of Object.keys(data[l].pictures)) assert.ok(hasPicture(w.normalize("NFC")) && starters.some((s) => s.words.includes(w.normalize("NFC"))), w);
    assert.ok(starters.filter((s) => s.words.some(hasPicture)).length >= 4);
    assert.ok(wordsInNote(starters.flatMap((s) => s.words).join(" "), l).size >= starters.length - 1);
  });
  test(`${l}: the whole alphabet is there, and each letter stands in its words`, () => {
    // Every letter that Unicode has for the script, but for the ones that no primer of the language teaches any more.
    const base = parseInt(LANGUAGES[l].letters.slice(2, 6), 16), given = new Set(letters.map((x) => x[0]));
    for (let at = 0x05; at <= 0x39; at++) {
      const c = String.fromCodePoint(base + at).normalize("NFC");
      if (/^\p{Lo}/u.test(c) && !(UNTAUGHT[l] ?? "").includes(c)) assert.ok(given.has(c) || letters.includes(c), `${c} is missing`);
    }
    assert.ok(new Set(letters).size === letters.length && letters.every((x) => own.test(x) && x === x.normalize("NFC")));
    for (const { letter, words } of GROUPS.flatMap((g) => alphabet[g])) {
      assert.ok(words.length <= 2 && new Set(words).size === words.length, letter);
      assert.match(nameOf(letter, l), new RegExp(`^[${LANGUAGES[l].letters} -]+$`));
      for (const w of words) {
        const [before, hit, after] = mark(w, letter, l);
        assert.ok(hit && before + hit + after === w && own.test(w), `${letter} is not in ${w}`);
        assert.ok(!/^\p{M}/u.test(after) && !/^\p{M}/u.test(hit), `${w} is cut inside a letter`);
      }
      for (const n of [2, 3]) assert.equal(new Set(findChoices(letter, [], n, l)).size, n, letter);
    }
    const words = GROUPS.flatMap((g) => alphabet[g]).flatMap((r) => r.words);
    assert.ok(words.filter(hasPicture).length > letters.length * 0.75);
    for (const g of GROUPS) for (const list of Object.values((alphabets as unknown as Record<string, Record<string, Record<string, string>>>)[l][g])) for (const w of list.split(" ").filter((x) => x.includes("="))) assert.ok(hasPicture(w.split("=")[0]), w);
  });
  test(`${l}: the mirror's example has words to turn, and enough to count`, () => {
    const words = example(l);
    assert.ok(words.length > 10);
    assert.ok(words.filter((w) => w.swap && own.test(w.swap.text)).length >= 3);
    assert.ok(words.every((w) => !w.swap || !loan(w.swap.text, l)), "a borrowed word is offered as native");
    assert.ok(words.every((w) => !/[[\]=]/.test(w.text)));
  });
}
test("a consonant with a vowel sign, a conjunct or a nasal does not stand for its letter", () => {
  for (const [letter, word, l] of [["क", "किताब", "hi"], ["क", "क्या", "hi"], ["प", "पंखा", "mr"], ["க", "காகம்", "ta"], ["ਕ", "ਕੰਮ", "pa"], ["ক", "কলা", "hi"]] as const) assert.ok(!fits(letter, word, l), word);
});
test("endings join an English word only in the languages that have them", () => {
  assert.deepEqual(split("इस office में", "hi"), ["इस", "office", "में"]);
  assert.deepEqual(split("आज office मध्ये", "mr"), ["आज", "office-मध्ये"]);
  assert.deepEqual(split("ఈ office లో", "te"), ["ఈ", "office-లో"]);
});
test("parts are filled in, and an unknown one stays to be seen", () => assert.equal(fill("{a} of {b}", { a: "1" }), "1 of {b}"));
test("every example's words that turn are native, and the first page has words to guess", () => {
  for (const l of LANGUAGE_LIST) {
    const own = new RegExp(`[${LANGUAGES[l].letters}]`), turned = example(l).map((w) => native(w, l)).filter((x) => x !== undefined);
    assert.ok(turned.length >= 3 && turned.every((x) => own.test(x)), l);
    const guess = surprises(l);
    assert.ok(guess.length >= 3 && new Set(guess.map((g) => g.native.text)).size === guess.length, l);
  }
  assert.ok(example("ta").some((w) => native(w, "ta") === "அலுவலகத்தில்".normalize("NFC")));
});
