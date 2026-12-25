import assert from "node:assert/strict";
import { test } from "node:test";
import lines from "@/data/learn-lines.json";
import { likeness, repeated, type LearnLine } from "@/lib/game/repeat";

test("likeness counts edits against the longer text", () => {
  assert.equal(likeness("kolom", "kolom"), 1);
  assert.equal(likeness("kola", "kolom"), 0.6);
  assert.equal(likeness("", "kolom"), 0);
});
test("a repeated word counts whole, with an ending, inside a phrase or slightly off, and another word does not", () => {
  for (const said of ["কলম", "কলমটা।", "ক-এ কলম", "এটা কলম"]) assert.ok(repeated("word", ["কলম"], said), said);
  assert.ok(repeated("word", ["উড়োজাহাজ"], "উড়জাহাজ"));
  for (const [form, said] of [["चलभाष", "चलबाश।"], ["கணினி", "கனினி"], ["కలం", "కలమ్."], ["কেদারা", "কে দ্বারা?"], ["ਘੜੀ", "ਕੜੀ।"], ["ताट", "टाट."]]) assert.ok(repeated("word", [form], said), said);
  for (const [form, other] of [["थैला", "थाली"], ["நாற்காலி", "நாட்காட்டி"], ["চাবি", "চামচ"]]) assert.ok(!repeated("word", [form], other), other);
  for (const said of ["", "কলা", "pen"]) assert.ok(!repeated("word", ["কলম"], said), said);
  assert.ok(!repeated("word", ["মুঠোফোন"], "ফোন"));
});
test("a repeated letter allows the letters its name is confused with, not others", () => {
  for (const [letter, said] of [["ক", "ক"], ["থ", "থা"], ["প", "ফো"], ["ঊ", "ও"], ["চ", "6।"], ["ন", "9।"], ["ঐ", "ওই।"], ["ਘ", "ਕ।"], ["ಕ", "ಖ."]]) assert.ok(repeated("letter", [letter], said), letter);
  for (const [letter, said] of [["ক", "ম"], ["ক", "কলকাতা"], ["ক", "6।"], ["ব", ""]]) assert.ok(!repeated("letter", [letter], said), letter);
});
test("each sentence passes for itself, without punctuation, and never for another or for its first half", () => {
  for (const [language, list] of Object.entries(lines) as [string, LearnLine[]][]) {
    assert.equal(new Set(list.map((l) => l.id)).size, 10, language);
    for (const a of list) {
      assert.ok(a.roman && a.en && a.text === a.text.normalize("NFC").trim(), a.text);
      assert.ok(repeated("line", [a.text], a.text.replace(/[।,?]/g, "")), a.text);
      assert.ok(!repeated("line", [a.text], a.text.slice(0, a.text.length / 2)), a.text);
      for (const b of list) assert.equal(repeated("line", [a.text], b.text), a === b, `${a.text} / ${b.text}`);
    }
  }
});
