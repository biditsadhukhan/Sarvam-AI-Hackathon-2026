import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { homeOf, lessonOf, lessonsOf, NEEDS, needOf, needs, PAGES, PERSONS, PLACES, slugsOf, WAYS, type Place } from "@/components/places";
import { hero, HERO_PLACES } from "@/lib/explain/hero";
import { LESSONS } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";

const PARTS = Object.keys(PLACES) as Place[];
test("every part but the practice and the guide belongs to one problem", () => {
  for (const p of PARTS) assert.equal(needs.filter((x) => x.parts.includes(p)).length, p === "guide" || p === "words" ? 0 : 1, p);
  assert.equal(needOf("health")?.id, "clinic");
});
test("each of the six problems is in one of the three groups, in the same order", () => assert.deepEqual(WAYS.flatMap((x) => x.of), NEEDS.map((x) => x.id)));
test("every problem, lesson and part has an address of its own", () => {
  const all: string[] = [...NEEDS.map((x) => `/${x.id}`), ...needs.flatMap((x) => slugsOf(x).map((slug) => `/${x.id}/${slug}`)), ...PARTS.filter((p) => p !== "code").map((p) => PLACES[p].href)];
  assert.equal(new Set(all).size, all.length);
  for (const to of [...LESSONS.map(lessonOf), ...PERSONS.map(homeOf)]) assert.ok(all.includes(to), to);
  assert.equal(needs.flatMap(lessonsOf).length, LESSONS.length);
  for (const id of PAGES) assert.ok(!existsSync(`app/${id}`), `a folder of that name would hide the page of ${id}`);
});
test("every place has a sentence of its own with hard words to turn, in every language", () => {
  for (const l of LANGUAGE_LIST) assert.equal(new Set(HERO_PLACES.map((p) => hero(l, p).map((w) => w.text).join(" "))).size, HERO_PLACES.length, l);
  for (const l of LANGUAGE_LIST) for (const p of HERO_PLACES) {
    const words = hero(l, p), own = new RegExp(`[${LANGUAGES[l].letters}]`), turned = words.filter((w) => w.to);
    assert.ok(turned.length >= 3 && words.length > turned.length && turned.every((w) => own.test(w.to!) && w.to !== w.text), `${l} ${p}`);
    assert.ok(words.every((w) => !/[[\]=]/.test(w.text + (w.to ?? ""))), `${l} ${p}`);
  }
});
