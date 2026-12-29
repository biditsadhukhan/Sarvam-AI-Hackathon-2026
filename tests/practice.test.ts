import assert from "node:assert/strict";
import { test } from "node:test";
import { once, type Hard } from "@/lib/explain/find";
import { example, lessonAt, LESSONS, nod, SAY_BACK, topicsFor } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { repeated } from "@/lib/game/repeat";
import { addFirst, after, answered, due, EMPTY, firsts, forms, keep, known, learned, nextDay, parse, result, starters, understood } from "@/lib/practice/deck";

const word = (said: string, easy?: string): Hard => ({ from: 0, to: 0, said, by: "list", ...(easy ? { easy: { text: easy, roman: "x" } } : {}) });
const DAY = "2026-12-30";

test("a hard word is kept once, in its language, and only when there is an easier one", () => {
  const deck = keep(keep(EMPTY, once([word("औषधि", "दवा"), word("biopsy")]), "hi", DAY), [word("औषधि", "दवा")], "hi", DAY);
  assert.deepEqual(due(deck, "hi", DAY).map((c) => c.hard), ["औषधि"]);
  assert.deepEqual(due(deck, "bn", DAY), []);
});
test("a word that is known comes back later each time, over the new year too, and a missed one the same day", () => {
  let deck = keep(EMPTY, [word("औषधि", "दवा")], "hi", DAY), day = DAY;
  const gaps = [1, 3, 7, 21, 60, 60];
  for (const gap of gaps) {
    deck = answered(deck, due(deck, "hi", day)[0], true, day);
    assert.equal(nextDay(deck, "hi", day), after(day, gap));
    assert.deepEqual(due(deck, "hi", day), []);
    day = after(day, gap);
  }
  assert.equal(after(DAY, 3), "2027-01-02");
  assert.equal(known(deck, "hi"), 1);
  deck = answered(deck, due(deck, "hi", day)[0], false, day);
  assert.equal(due(deck, "hi", day).length, 1);
  assert.equal(known(deck, "hi"), 0);
  assert.equal(deck.days.length, gaps.length + 1);
});
test("saying a known word again starts it over", () => {
  let deck = keep(EMPTY, [word("औषधि", "दवा")], "hi", DAY);
  for (let i = 0; i < 3; i++) deck = answered(deck, deck.cards[0], true, DAY);
  assert.equal(due(keep(deck, [word("औषधि", "दवा")], "hi", DAY), "hi", DAY).length, 1);
});
test("only the newest first tries are shown, for one language", () => {
  let deck = EMPTY;
  for (let i = 0; i < 12; i++) deck = addFirst(deck, { language: i % 2 ? "hi" : "bn", listener: "patient", topic: "bp", day: DAY, hard: i });
  assert.deepEqual(firsts(deck, "hi").map((f) => f.hard), [1, 3, 5, 7, 9, 11]);
});
test("what the browser kept is read back, and anything else is an empty deck", () => {
  const deck = keep(EMPTY, [word("औषधि", "दवा")], "hi", DAY);
  assert.deepEqual(parse(JSON.stringify(deck)), deck);
  for (const bad of [null, "", "{", "[]", '{"cards":[null,{"hard":1}],"firsts":3}']) assert.deepEqual(parse(bad), EMPTY);
});
test("either half of an answer with an or in it counts, and the hard word does not", () => {
  const f = forms({ text: "खाना या लेना", roman: "" });
  assert.ok(repeated("word", f, "लेना।") && repeated("word", f, "खाना") && !repeated("word", f, "सेवन"));
  for (const l of ["hi", "bn"] as const) for (const c of starters(l, DAY)) assert.ok(repeated("word", forms(c.easy), c.easy.text) && !repeated("word", forms(c.easy), c.hard), c.hard);
  assert.equal(starters("hi", DAY).length, 5);
});
test("every language has a formal example and a simple one, in its own letters", () => {
  for (const l of LANGUAGE_LIST) for (const who of ["patient", "customer", "grandmother"] as const) { const x = example(l, who), own = new RegExp(`[${LANGUAGES[l].letters}]`); assert.ok(own.test(x.formal) && own.test(x.simple) && x.formal !== x.simple, `${l} ${who}`); }
});
test("something of your own has an example in every language, and never the one of a lesson or of another listener", () => {
  for (const l of LANGUAGE_LIST) {
    const own = (["patient", "customer", "grandmother", "news"] as const).map((who) => example(l, who, true)), lessons = (["patient", "customer", "grandmother"] as const).map((who) => example(l, who).formal);
    const texts = [...own.map((x) => x.formal), ...lessons];
    assert.equal(new Set(texts).size, texts.length, l);
    assert.ok(own.every((x) => x.formal !== x.simple), l);
  }
});
test("a lesson is learned when everything came across, and the first time stays as it was", () => {
  const at = { language: "hi", listener: "patient", topic: "bp", of: 3, day: DAY } as const;
  let deck = understood(EMPTY, at, 1);
  assert.equal(learned(result(deck, "hi", "patient", "bp")), false);
  deck = understood(understood(deck, at, 3), at, 2);
  assert.deepEqual(result(deck, "hi", "patient", "bp"), { ...at, first: 1, best: 3 });
  assert.equal(learned(result(deck, "hi", "patient", "bp")), true);
  assert.equal(result(deck, "bn", "patient", "bp"), undefined);
  assert.deepEqual(parse(JSON.stringify(deck)), deck);
  assert.deepEqual(parse(JSON.stringify({ cards: [], firsts: [], days: [] })).took, []); // what a browser kept before there were lessons
});
test("the lessons are the topics of all three listeners, each once, and she can nod in every language", () => {
  assert.equal(LESSONS.length, (["patient", "customer", "grandmother"] as const).reduce((n, who) => n + topicsFor(who).length, 0));
  assert.equal(new Set(LESSONS.map((l) => `${l.listener} ${l.topic.id}`)).size, LESSONS.length);
  LESSONS.forEach((l, i) => assert.equal(lessonAt(l.listener, l.topic.id), i));
  assert.equal(lessonAt("patient", "nothing"), -1);
  for (const l of LANGUAGE_LIST) {
    const nods = ["start", "patient", "customer", "grandmother"].map((who) => nod(l, who));
    assert.equal(new Set(nods).size, 4, `${l}: two people answer with the same words`);
    for (const x of [...nods, SAY_BACK[l]]) assert.match(x, new RegExp(`[${LANGUAGES[l].letters}]`));
  }
});
test("the hard words of the first time stay, so that a later time can be compared with them", () => {
  const now = { language: "hi", listener: "patient", topic: "bp", of: 3, day: DAY } as const;
  let deck = understood(understood(EMPTY, { ...now, hard: 6 }, 1), { ...now, hard: 1 }, 3);
  assert.deepEqual([deck.took[0].hard, deck.took[0].first, deck.took[0].best], [6, 1, 3]);
  // Kept before the hard words were counted: it must not take a later number for the first one.
  deck = understood(parse(JSON.stringify({ took: [{ ...now, first: 1, best: 1 }] })), { ...now, hard: 1 }, 3);
  assert.equal(deck.took[0].hard, undefined);
  assert.equal(deck.took[0].first, 1);
});
