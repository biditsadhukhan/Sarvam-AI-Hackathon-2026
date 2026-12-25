/**
 * Checks recognition with generated speech: Bulbul says every word and line, Saaras writes down what it heard, the game judges it.
 * Generated speech is clearer than a real player, so a word that fails here will fail in the game, but a pass still needs real voices.
 *
 *   npm run speech-test -- results.json     (needs SARVAM_API_KEY; about 200 short calls, 4 minutes)
 */
import { writeFileSync } from "node:fs";
import bank from "@/data/game-words.json";
import data from "@/data/game-lines.json";
import { hear } from "@/lib/game/hear";
import { judge, judgeLine, type Item, type Line } from "@/lib/game/judge";
import { sarvam } from "@/lib/server";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
const items = bank.bn as Item[], lines = data.bn as Line[];

let next = 0;
/** Keeps under Sarvam's 60 calls a minute, and tries again when it is busy. */
async function call<R>(fn: () => Promise<R>): Promise<R> {
  for (let attempt = 0; ; attempt++) {
    const wait = next - Date.now();
    next = Math.max(next, Date.now()) + 1250;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try { return await fn(); } catch (e) {
      if (attempt === 4 || !/busy|429|5\d\d/.test((e as Error).message)) throw e;
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}
async function speak(text: string) {
  const { audios } = await call(() => sarvam("/text-to-speech", {
    text: /[।!?]$/.test(text) ? text : `${text}।`, language_code: "bn-IN", model: "bulbul:v4-flash", speaker: "roopa_bn_conversational", output_audio_codec: "wav",
  }));
  return new File([Buffer.from(audios[0], "base64")], "say.wav", { type: "audio/wav" });
}

async function main() {
  const words = [];
  for (const item of items) for (const [said, text] of [...item.native.map((f) => ["native", f.text]), ["borrowed", item.borrowed[0]]]) {
    const audio = await speak(text);
    const hinted = await call(() => hear(audio, "bn", [item])), plain = await call(() => hear(audio, "bn"));
    const ok = (heard: string) => judge(item, heard).right === (said === "native");
    words.push({ item: item.id, said, text, hinted, hintedOk: ok(hinted), plain, plainOk: ok(plain) });
    console.log(`${ok(hinted) ? "ok " : "BAD"} ${ok(plain) ? "ok " : "BAD"} ${item.id} (${said}) ${text} → with hints: ${hinted} | without: ${plain}`);
  }
  const read = [];
  for (const line of lines) for (const swapped of [true, false]) {
    const text = line.words.map((w) => (w.item && swapped ? items.find((i) => i.id === w.item)!.native[0].text : w.text)).join(" ");
    const audio = await speak(text);
    const heard = await call(() => hear(audio, "bn", items.filter((i) => line.words.some((w) => w.item === i.id))));
    const { score } = judgeLine(line, items, heard), want = swapped ? 100 : 0;
    read.push({ line: line.id, text, heard, score, want });
    console.log(`${score === want ? "ok " : "BAD"} ${line.id} scored ${score}, should be ${want}: ${text} → ${heard}`);
  }
  const share = (list: boolean[]) => `${list.filter(Boolean).length} of ${list.length}`;
  console.log(`\nWords with hints: ${share(words.map((w) => w.hintedOk))}. Without: ${share(words.map((w) => w.plainOk))}. Lines: ${share(read.map((r) => r.score === r.want))}.`);
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ words, lines: read }, null, 1) + "\n");
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
