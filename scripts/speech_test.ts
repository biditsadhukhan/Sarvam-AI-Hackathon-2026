/**
 * Checks recognition with generated speech: Bulbul says every word and line, Saaras writes down what it heard, the game judges it.
 * Generated speech is clearer than a real player, so a word that fails here will fail in the game, but a pass still needs real voices.
 *
 *   npm run speech-test -- bn results.json     (needs SARVAM_API_KEY; about 250 short calls, 4 minutes a language)
 */
import { writeFileSync } from "node:fs";
import bank from "@/data/game-words.json";
import data from "@/data/game-lines.json";
import { hear } from "@/lib/game/hear";
import { judge, judgeHeard, judgeLine, type Item, type Line, unsettled } from "@/lib/game/judge";
import { isLanguage, LANGUAGES, type Language } from "@/lib/game/languages";
import { sarvam } from "@/lib/server";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
const [asked = "bn", file] = process.argv.slice(2);
if (!isLanguage(asked)) throw new Error(`Unknown language ${asked}. Use one of ${Object.keys(LANGUAGES).join(", ")}.`);
const language: Language = asked;
const { code, voice } = LANGUAGES[language];
const items = bank[language] as Item[], lines = data[language] as Line[];

/** Keeps under Sarvam's 60 calls a minute, which it counts apart for speaking and hearing, and tries again when it is busy. */
function pace() {
  let next = 0;
  return async <R>(fn: () => Promise<R>): Promise<R> => {
    for (let attempt = 0; ; attempt++) {
      const wait = next - Date.now();
      next = Math.max(next, Date.now()) + 1250;
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      try { return await fn(); } catch (e) {
        if (attempt === 4 || !/busy|429|5\d\d/.test((e as Error).message)) throw e;
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  };
}
const speaking = pace(), hearing = pace();

async function speak(text: string) {
  const { audios } = await speaking(() => sarvam("/text-to-speech", {
    text: /[।.!?]$/.test(text) ? text : `${text}${/^(bn|hi)$/.test(language) ? "।" : "."}`, language_code: code, model: "bulbul:v4-flash", speaker: voice, output_audio_codec: "wav",
  }));
  return new File([Buffer.from(audios[0], "base64")], "say.wav", { type: "audio/wav" });
}

/** Runs the job on every entry, a few at a time, and keeps the order. */
async function each<T, R>(list: T[], job: (entry: T) => Promise<R>) {
  const out: R[] = [];
  let at = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { while (at < list.length) { const i = at++; out[i] = await job(list[i]); } }));
  return out;
}

async function main() {
  const latin = (s: string) => /^[\x20-\x7e]+$/.test(s);
  const said = items.flatMap((item) => [
    ...item.native.map((f) => ({ item, said: "native", text: f.text })),
    ...item.borrowed.filter((b) => !latin(b)).map((text) => ({ item, said: "borrowed", text })),
  ]);
  const words = await each(said, async ({ item, said, text }) => {
    const audio = await speak(text);
    const hinted = await hearing(() => hear(audio, language, [item, ...items]));
    const plain = await hearing(() => hear(audio, language));
    const ok = (heard: string) => judge(item, heard).right === (said === "native");
    const gameOk = judgeHeard(item, { plain, hinted }).right === (said === "native");
    console.log(`${gameOk ? "ok " : "BAD"} ${ok(hinted) ? "ok " : "BAD"} ${ok(plain) ? "ok " : "BAD"} ${item.id} (${said}) ${text} → with hints: ${hinted} | without: ${plain}`);
    return { item: item.id, said, text, gameOk, hinted, hintedOk: ok(hinted), plain, plainOk: ok(plain) };
  });
  const read = await each(lines.flatMap((line) => [{ line, swapped: true }, { line, swapped: false }]), async ({ line, swapped }) => {
    const text = line.words.map((w) => (w.item && swapped ? items.find((i) => i.id === w.item)!.native[0].text : w.text)).join(" ");
    const audio = await speak(text);
    const asked = items.filter((i) => line.words.some((w) => w.item === i.id));
    const plain = await hearing(() => hear(audio, language));
    const hinted = unsettled(asked, plain) ? await hearing(() => hear(audio, language, [...asked, ...items])) : undefined;
    const { score } = judgeLine(line, items, { plain, hinted }), want = swapped ? 100 : 0;
    console.log(`${score === want ? "ok " : "BAD"} ${line.id} scored ${score}, should be ${want}: ${text} → ${plain}${hinted === undefined ? "" : ` | with hints: ${hinted}`}`);
    return { line: line.id, text, plain, hinted, score, want };
  });
  const share = (list: boolean[]) => `${list.filter(Boolean).length} of ${list.length}`;
  const of = (kind: string, how: "gameOk" | "hintedOk" | "plainOk") => share(words.filter((w) => w.said === kind).map((w) => w[how]));
  console.log(`\n${LANGUAGES[language].en}. Native words accepted: ${of("native", "gameOk")} by the game, ${of("native", "hintedOk")} with hints, ${of("native", "plainOk")} without. `
    + `Borrowed words refused: ${of("borrowed", "gameOk")} by the game, ${of("borrowed", "hintedOk")} with hints, ${of("borrowed", "plainOk")} without. Lines: ${share(read.map((r) => r.score === r.want))}.`);
  if (file) writeFileSync(file, JSON.stringify({ language, words, lines: read }, null, 1) + "\n");
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
