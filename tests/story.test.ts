import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { FEELINGS, recording, SCENE_LIST, SCENES } from "@/lib/feelings";
import { LANGUAGE_LIST } from "@/lib/game/languages";
import { needs, slugsOf } from "@/components/places";
import { goes, isTopic, TOPIC_LIST, topicOf } from "@/lib/guide/topics";
import { clean, has, script } from "@/lib/story/parts";
import { ready } from "@/lib/story/ready";
import { parse } from "@/lib/story/write";

test("every language has three stories, with both words and a recording of each line", () => {
  for (const l of LANGUAGE_LIST) {
    const all = ready(l);
    assert.equal(all.length, 3, l);
    for (const s of all) {
      const told = s.parts.slice(0, -1).map((p) => p.text).join(" ");
      for (const w of s.words) assert.ok(has(told, w), `${l}: ${w} is not in its story`);
      for (const p of s.parts) assert.deepEqual(clean(p, l), p);
      assert.equal(s.files!.length, s.parts.length);
      for (const f of s.files!) assert.ok(existsSync(`public${f}`), f);
    }
  }
});

test("both sentences are recorded in four feelings in every language, and are the ones shown as their translations", () => {
  for (const l of LANGUAGE_LIST) for (const s of SCENE_LIST) {
    for (const f of FEELINGS) assert.ok(statSync(`public${recording(l, s, f.id)}`).size > 4000, `${l} ${s} ${f.id}`);
    assert.equal(JSON.parse(readFileSync(`messages/${l}.json`, "utf8"))[SCENES[s].english], SCENES[s].said[l], l);
  }
});

test("only the tags for a child's story reach Bulbul, and never from the text", () => {
  assert.equal(script({ text: "नमस्ते!", feel: "happy", sound: "LAUGH" }), "<happy>नमस्ते! [LAUGH]");
  for (const feel of ["lust", "angry"]) assert.deepEqual(clean({ text: "नमस्ते!", feel, sound: "CRY" }, "hi"), { text: "नमस्ते!" });
  for (const text of ["<shout>नमस्ते", "नमस्ते [CRY]", "hello", "হ্যালো", "", "न".repeat(200)]) assert.equal(clean({ text }, "hi"), null, text);
});

test("a written story counts only with four good lines and both words", () => {
  const good = "happy|none|एक आम आया।\nfear|none|अरे, बोला आलू!\nwhisper|none|श्श, बोला आम।\nhappy|LAUGH|दोनों नाचे!";
  assert.equal(parse(good, ["आम", "आलू"], "hi")?.length, 4);
  assert.equal(parse(good, ["आम", "कप"], "hi"), null);
  assert.equal(parse(good.split("\n").slice(1).join("\n"), ["आम", "आलू"], "hi"), null);
  assert.equal(parse(good.replace("एक आम आया।", "One आम came."), ["आम", "आलू"], "hi"), null);
});

test("the voice guide knows which part a page belongs to, and its links are real pages", () => {
  assert.equal(topicOf("/"), "app"); assert.equal(topicOf("/clinic/bp"), "clinic"); assert.equal(topicOf("/clinic/own"), "explain"); assert.equal(topicOf("/insurance/own"), "explain"); assert.equal(topicOf("/child"), "letters"); assert.equal(topicOf("/stories"), "stories"); assert.equal(topicOf("/own-words"), "mirror"); assert.equal(topicOf("/mirror"), "mirror"); assert.equal(topicOf("/health"), "health"); assert.equal(topicOf("/challenge"), "challenge"); assert.equal(topicOf("/letters"), "letters"); assert.equal(topicOf("/login"), "board"); assert.equal(topicOf("/guide"), "app");
  for (const id of TOPIC_LIST) { const to = goes(id); assert.ok(!to || existsSync(`app${to}/page.tsx`) || needs.some((x) => to === `/${x.id}` || slugsOf(x).some((slug) => to === `/${x.id}/${slug}`)), id); }
  assert.equal(isTopic("toString"), false);
});
