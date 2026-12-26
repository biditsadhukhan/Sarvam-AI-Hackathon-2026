import assert from "node:assert/strict";
import { test } from "node:test";
import type { Hard } from "@/lib/explain/find";
import { gaps, MOST_QUESTIONS, readQuestion, readReply, took } from "@/lib/explain/gaps";
import { topic } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";

const hard = (said: string, easy?: string): Hard => ({ from: 0, to: 0, said, by: "list", ...(easy ? { easy: { text: easy, roman: "x" } } : {}) });
const HI = LANGUAGES.hi.letters, ML = LANGUAGES.ml.letters;

test("she asks about a word first, then what was left out, and never more than a few things", () => {
  const words = [hard("biopsy"), hard("औषधि", "दवा"), hard("सेवन", "खाना"), hard("औषधि", "दवा")];
  assert.deepEqual(gaps({ hard: words, points: [false, true, true] }), [{ word: "औषधि", means: "दवा" }, { point: 0 }, { word: "सेवन", means: "खाना" }]);
  assert.equal(gaps({ hard: words, points: [false, false, false] }).length, MOST_QUESTIONS);
  assert.deepEqual(gaps({ hard: [], points: null }), []);
  assert.deepEqual(gaps({ hard: [], points: [true, true, true] }), []);
});
test("a point counts when it was said at first or came across later", () => {
  const bp = topic("bp", "patient")!;
  assert.deepEqual(took(bp, [false, true, false], [{ word: "औषधि" }, { point: 0 }]), [true, true, false]);
});
test("a suggested answer with a number in it is not offered", () => {
  assert.deepEqual(readQuestion("Q: “औषधि?” यह क्या है?\nA: दवा।\nQE: Aushadhi? What is it?", HI), { say: "औषधि? यह क्या है?", english: "Aushadhi? What is it?", help: "दवा।", helpEnglish: null });
  assert.equal(readQuestion("Q: कितनी बार?\nA: दिन में २ बार।", HI)?.help, null);
  assert.equal(readQuestion("Q: कितने दिन?\nA: -", HI)?.help, null);
});
test("an English word may be repeated but not brought in", () => {
  assert.equal(readQuestion("Q: എന്താ?\nA: വിടാതെ എന്ന് meanings.", ML)?.help, null);
  assert.equal(readQuestion("Q: waiting period क्या है?\nA: रुकने का समय।", HI, "इस policy में waiting period है")?.say, "waiting period क्या है?");
  assert.equal(readQuestion("Q: what is it?", HI), null);
  assert.equal(readQuestion("Q: ಅಂದ್ರೆ ಏನು?\nA: ಇದರ मतलब ಬಿಪಿ.", LANGUAGES.kn.letters)?.help, null);
});
test("without a clear verdict there is no reply", () => {
  assert.deepEqual(readReply("V: W\nR: तो बंद कर दूँ?", HI), { verdict: "wrong", say: "तो बंद कर दूँ?", english: null, heardEnglish: null });
  assert.equal(readReply("R: अच्छा।", HI), null);
  assert.equal(readReply("V: maybe\nR: अच्छा।", HI), null);
});
