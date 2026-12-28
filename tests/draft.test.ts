import assert from "node:assert/strict";
import { test } from "node:test";
import { fine, lines, readDraft, safe, sameNumbers, still, takes, unasked, unnamed, wordsFor } from "@/lib/explain/draft";
import type { Hard } from "@/lib/explain/find";
import { example, LESSONS, topicsFor } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";

const hi = LANGUAGES.hi.letters, word = (said: string, by: Hard["by"] = "ai", easy?: string): Hard => ({ from: 0, to: 0, said, by, ...(easy && { easy: { text: easy, roman: "x" } }) });

test("a number that was dropped, doubled, changed or made up is seen, in any digits", () => {
  const dose = "रोज़ 2 गोली, 5 दिन तक।";
  assert.ok(sameNumbers(dose, "5 दिन तक रोज़ 2 गोली लीजिए।"));
  assert.ok(sameNumbers(dose, "रोज़ २ गोली, ५ दिन।"));
  for (const bad of ["रोज़ गोली, 5 दिन।", "रोज़ 3 गोली, 5 दिन।", "रोज़ 2 गोली, 5 दिन, 2 बार।", "रोज़ 2 गोली, 50 दिन।"]) assert.ok(!sameNumbers(dose, bad), bad);
});
test("a PIN, an OTP and ORS keep their names, in every language and in either letters", () => {
  assert.deepEqual(unnamed("पिन अथवा ओटीपी", "गुप्त नंबर या OTP"), ["PIN"]);
  for (const l of LANGUAGE_LIST) {
    const { formal, simple } = example(l, "grandmother")!;
    assert.deepEqual(unnamed(formal, "x"), ["PIN", "OTP"], l);
    assert.deepEqual(unnamed(formal, simple), [], l);
    assert.deepEqual(unnamed(formal, "PIN, OTP"), [], l);
  }
});
test("only a text in the language itself is taken for a draft", () => {
  const before = "औषधि का सेवन करें और नमक कम खाएँ।";
  assert.equal(readDraft(' "दवा  लीजिए। high BP है।" ', hi, before), "दवा लीजिए। high BP है।".normalize("NFC"));
  for (const bad of ["Take the medicine.", "medicine लीजिए।", "ওষুধ খান। दवा", "दवा लीजिए। ".repeat(30), ""]) assert.equal(readDraft(bad, hi, before), null, bad);
});
test("only words worth another round count as hard", () => {
  const first = [word("उच्च रक्तचाप", "list", "हाई बीपी"), word("biopsy")];
  assert.deepEqual(still([word("हाई"), word("OTP", "ai", "नंबर"), word("जाँच"), word("माह", "ai", "महीना"), word("biopsy"), word("औषधि", "list")], first).map((h) => h.said), ["माह", "biopsy", "औषधि"]);
});
test("a draft is only safe when nothing was lost, added or counted differently", () => {
  const ok = { hard: [], maybe: [], lost: [], added: [], numbers: true };
  assert.ok(fine(ok)); assert.ok(safe({ ...ok, hard: ["माह"] })); assert.ok(!fine({ ...ok, hard: ["माह"] }));
  for (const bad of [{ lost: ["x"] }, { added: ["x"] }, { numbers: false }]) assert.ok(!safe({ ...ok, ...bad }));
});
test("a policy and the news are never given to the agent, and neither is English or a long text", () => {
  assert.deepEqual([...new Set(LESSONS.map((l) => l.listener))].filter(wordsFor), ["patient", "grandmother"]);
  assert.ok(!wordsFor("customer") && !wordsFor("news") && topicsFor("customer").length);
  assert.ok(takes("दवा लें।", hi)); assert.ok(!takes("Take it.", hi)); assert.ok(!takes("दवा लें। ".repeat(9), hi));
});
test("steps are read as they arrive, also when a line comes in two parts", () => {
  const a = lines('{"step":"find","hard":[]}\n{"step":"dra'); assert.equal(a.steps.length, 1);
  assert.deepEqual(lines(`${a.rest}ft","round":1,"text":"क"}\n`), { steps: [{ step: "draft", round: 1, text: "क" }], rest: "" });
});
test("the everyday word that the app offered is never called hard afterwards, but a new hard word is", () => {
  const first = [word("उच्च रक्तचाप", "list", "हाई बीपी")];
  assert.deepEqual(unasked([word("हाई"), word("जाँच"), word("औषधि", "list")], first).map((h) => h.said), ["जाँच", "औषधि"]);
});
