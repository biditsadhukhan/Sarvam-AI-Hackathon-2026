import assert from "node:assert/strict";
import { test } from "node:test";
import { isPlace, person, PERSONS, personOf, PLACES, type Place } from "@/components/places";
import { hero } from "@/lib/explain/hero";
import { topicsFor } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";

test("every part but the guide belongs to one person", () => {
  for (const p of Object.keys(PLACES) as Place[]) assert.equal(PERSONS.filter((x) => person(x).also.includes(p)).length, p === "guide" ? 0 : 1, p);
  assert.equal(personOf("health"), "patient");
});
test("what is chosen first is something that person has", () => {
  for (const p of PERSONS) { const { first, also, listener } = person(p); assert.ok(isPlace(first) ? also.includes(first) : listener && topicsFor(listener).some((t) => t.id === first), p); }
});
test("the home page has a sentence with hard words to turn in every language", () => {
  for (const l of LANGUAGE_LIST) {
    const words = hero(l), own = new RegExp(`[${LANGUAGES[l].letters}]`), turned = words.filter((w) => w.to);
    assert.ok(turned.length >= 3 && words.length > turned.length && turned.every((w) => own.test(w.to!) && w.to !== w.text), l);
    assert.ok(words.every((w) => !/[[\]=]/.test(w.text + (w.to ?? ""))), l);
  }
});
