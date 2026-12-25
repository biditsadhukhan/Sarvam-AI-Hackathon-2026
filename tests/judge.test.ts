import assert from "node:assert/strict";
import test from "node:test";
import bank from "@/data/game-words.json";
import lines from "@/data/game-lines.json";
import { LANGUAGE_LIST } from "@/lib/game/languages";
import { judge, judgeHeard, judgeLine, points, unsettled, type Item, type Line } from "@/lib/game/judge";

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
for (const language of LANGUAGE_LIST) {
  const items = bank[language] as Item[];
  const get = (id: string) => items.find((i) => i.id === id)!;
  const right = (id: string, said: string) => judge(get(id), said).right;

  test(`${language}: the word bank is sound, every native form scores and every borrowed form does not`, () => {
    assert.equal(new Set(items.map((i) => i.id)).size, items.length);
    for (const i of items) {
      assert.ok(i.native.length && i.borrowed.length && i.native.length + i.borrowed.length <= 50, i.id);
      for (const f of i.native) { assert.ok(right(i.id, f.text), f.text); assert.ok(right(i.id, f.roman), f.roman); }
      for (const b of i.borrowed) assert.deepEqual([judge(i, b).right, judge(i, b).borrowed.length > 0], [false, true], `${i.id}: ${b}`);
    }
  });

  test(`${language}: swapping a line scores by the share of marked words swapped`, () => {
    for (const line of lines[language] as Line[]) {
      const marked = line.words.filter((w) => w.item);
      assert.ok(marked.length > 0 && marked.every((w) => items.some((i) => i.id === w.item)), line.id);
      const read = (swap: number) => line.words.map((w) => (w.item && marked.indexOf(w) < swap ? get(w.item).native[0].text : w.text)).join(" ");
      for (let n = 0; n <= marked.length; n++) assert.equal(judgeLine(line, items, { plain: read(n) }).score, Math.round((100 * n) / marked.length), `${line.id}: ${read(n)}`);
      for (const w of marked) assert.ok(judge(get(w.item!), w.text).borrowed.length, w.text); // the marked word really is this item's borrowed one
    }
    assert.equal(judgeLine(lines[language][0] as Line, items, { plain: "" }).score, 0);
  });
}

test("a swapped line may take Bengali endings", () => {
  assert.equal(judgeLine(lines.bn[0] as Line, items, { plain: "মুঠোফোনটা মেজে রেখে দাও" }).score, 100);
});
test("Hindi spelling variants count", () => {
  const hi = (id: string, said: string) => judge((bank.hi as Item[]).find((i) => i.id === id)!, said);
  for (const [id, said] of [["pen", "यह कलम है"], ["table", "मेज"], ["computer", "सङ्गणक"], ["fan", "पङ्खा"], ["newspaper", "अखबार"], ["newspaper", "समाचारपत्र"], ["aeroplane", "हवाईजहाज"], ["chair", "कुर्सियां"]] as const)
    assert.ok(hi(id, said).right, said);
  assert.deepEqual(hi("phone", "फोन"), { right: false, borrowed: ["फ़ोन"] });
  assert.ok(!hi("key", "गाड़ी की").borrowed.length);
});
test("Marathi, Telugu and Tamil words count with their endings, and look-alikes do not", () => {
  const hear = (language: "mr" | "te" | "ta", id: string, said: string) => judge((bank[language] as Item[]).find((i) => i.id === id)!, said);
  for (const [l, id, said] of [["mr", "chair", "खुर्चीवर"], ["mr", "school", "शाळेत"], ["mr", "table", "मेजावर"], ["te", "chair", "కుర్చీలో"], ["te", "aeroplane", "విమానాన్ని"], ["te", "computer", "గణనయన్త్రం"],
    ["te", "bicycle", "ద్విచక్రవాహనం"], ["ta", "chair", "நாற்காலியில்"], ["ta", "aeroplane", "விமானத்தில்"], ["ta", "plate", "தட்டில்"], ["ta", "bag", "பையை"], ["ta", "newspaper", "நாளிதழைப்"]] as const)
    assert.ok(hear(l, id, said).right, said);
  assert.ok(!hear("ta", "bag", "பையன்").right); // a boy, not a bag
  assert.ok(!hear("mr", "light", "दिवाळी").right);
  assert.deepEqual(hear("ta", "phone", "போன வாரம் போனால்").borrowed, []); // "last week", "if you go"
});

test("spellings Saaras really used for the right word count", () => {
  for (const [language, id, said] of [["bn", "plate", "রিকাবি।"], ["bn", "phone", "মুঠো phone."], ["hi", "doctor", "वैद्या।"], ["mr", "bicycle", "द्विचक्र्री."],
    ["te", "pen", "కలమ్."], ["te", "pen", "సంచి కలముందా?"], ["te", "bicycle", "ద్విచక్రవాహనమ్."], ["te", "plate", "పల్లెం."], ["te", "doctor", "వైద్యుడి పేరు"], ["ta", "computer", "கணிணி."],
    ["mr", "key", "किल्या."], ["mr", "bicycle", "द्विचकरी."], ["ta", "window", "ஜனல்."], ["ta", "fan", "விசிரி."]] as const)
    assert.ok(judge((bank[language] as Item[]).find((i) => i.id === id)!, said).right, said);
});
test("hints decide only what the transcript without them leaves open", () => {
  const spoon = (bank.bn as Item[]).find((i) => i.id === "spoon")!, chair = (bank.bn as Item[]).find((i) => i.id === "chair")!;
  assert.deepEqual([unsettled([spoon], "spoon."), unsettled([spoon], "চামচ।"), unsettled([spoon, chair], "চামচ।")], [false, false, true]);
  assert.equal(judgeHeard(spoon, { plain: "spoon.", hinted: "চামচ।" }).right, false);
  assert.equal(judgeHeard(chair, { plain: "কে দ্বারা?", hinted: "কেদারা।" }).right, true);
  assert.equal(judgeHeard(chair, { plain: "কে দ্বারা?" }).right, false);
  assert.equal(judgeLine((lines.bn as Line[])[7], bank.bn as Item[], { plain: "প্লেটে চামচ দাও।", hinted: "থালায় চামচ দাও।" }).score, 50);
});
