import assert from "node:assert/strict";
import test from "node:test";
import type { Word } from "@/lib/mirror/read";
import { holds, richest, swapped } from "@/lib/mirror/sentence";
import { sample, seal, unseal } from "@/lib/mirror/voice";

process.env.SARVAM_API_KEY ??= "test";
const w = (text: string, to?: string): Word => (to ? { text, kind: "english", swap: { text: to, roman: "x", bank: false } } : { text, kind: "native" });
const wav = (seconds: number, loudFrom = 0) => {
  const n = seconds * 16_000, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0, "latin1"); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16_000, 24); b.writeUInt16LE(16, 34);
  for (let i = 0; i < n; i++) b.writeInt16LE(i >= loudFrom * 16_000 ? 8000 : 10, 44 + i * 2);
  return new Uint8Array(b);
};

test("a pass speaks only its own words, in the voice of its own recording, for an hour", () => {
  const words = [w("আজ"), w("late", "দেরি")], sound = wav(6), pass = seal(words, "bn", sound, 0);
  assert.deepEqual(unseal(pass, sound, 1000)?.words, words);
  assert.equal(unseal(pass, wav(7), 1000), null);
  assert.equal(unseal(pass, sound, 3_600_001), null);
  const [body, mark] = pass.split("."), other = JSON.parse(Buffer.from(body, "base64url").toString());
  other.words[0].text = "কাল";
  assert.equal(unseal(`${Buffer.from(JSON.stringify(other)).toString("base64url")}.${mark}`, sound, 1000), null);
  for (const bad of ["", "x", "x.y", `${pass}.z`]) assert.equal(unseal(bad, sound, 1000), null);
});
test("the voice sample is the fullest 12 seconds, and short or strange files give none", () => {
  const s = Buffer.from(sample(wav(29, 15))!);
  assert.equal(s.length, 44 + 12 * 32_000);
  assert.equal(s.readUInt32LE(40), 12 * 32_000);
  assert.equal(s.readInt16LE(44), 8000);
  assert.equal(sample(wav(4)), null);
  assert.equal(sample(new Uint8Array(400_000)), null);
});
test("the sentence with the most swaps is chosen", () => {
  const words = [w("আমি"), w("এলাম।"), w("office-এ", "কার্যালয়"), w("late", "দেরি"), w("হল।"), w("friend", "বন্ধু"), w("ছিল।")];
  assert.deepEqual(richest(words)?.map((x) => x.text), ["office-এ", "late", "হল।"]);
  assert.equal(richest([w("আমি"), w("এলাম।")]), null);
});
test("the plain sentence joins endings the Bengali way", () => {
  assert.equal(swapped([w("office-এ", "কার্যালয়"), w("meeting-এ,", "সভা"), w("friend-এর", "বন্ধু"), w("friend-দের", "বন্ধু"), w("mobile-এর", "মুঠোফোন"), w("ছিল।")], "bn").normalize("NFC"),
    "কার্যালয়ে সভায়, বন্ধুর বন্ধুদের মুঠোফোনের ছিল।".normalize("NFC"));
});
test("a rewrite must keep what was said", () => {
  const said = [w("আজ"), w("সকালে"), w("office-এ", "কার্যালয়"), w("late", "দেরি"), w("হলাম।")];
  assert.ok(holds(said, "আজ সকালে কার্যালয়ে দেরি হলো।"));
  assert.ok(!holds(said, "আজ সকালে অফিসে দেরি হলাম।"));
  assert.ok(!holds(said, "কাল রাতে কার্যালয়ে দেরি হলাম।"));
  assert.ok(!holds(said, "আজ সকালে কার্যালয়ে দেরি হলাম। আর কোনোদিন এমন করব না।"));
  assert.ok(!holds(said, ""));
});
