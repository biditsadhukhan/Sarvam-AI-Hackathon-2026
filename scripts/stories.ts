/**
 * Makes public/stories, the ready stories in data/stories.json, public/feelings, the two sentences in lib/feelings.ts said in four ways, and public/quick, what is
 * heard in the story on the first page (lib/quick.ts). Sarvam's latest TTS model performs them. Saaras listens to every take, and the one closest to the text is kept, because it can miss a word. Run it again after changing a story; a line that has its recording is left alone unless named.
 *
 *   npm run stories -- hi hi-2-3 bn-did-sad ta-patient-yes     (needs SARVAM_API_KEY and ffmpeg; every language when none is named, about 4 minutes)
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { FEELINGS, recording, SCENE_LIST, SCENES } from "@/lib/feelings";
import { hearRepeat } from "@/lib/game/hear";
import { isLanguage, LANGUAGE_LIST } from "@/lib/game/languages";
import { spoken } from "@/lib/quick";
import type { Acted } from "@/lib/story/parts";
import { ready } from "@/lib/story/ready";
import { perform } from "@/lib/story/write";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
const args = process.argv.slice(2), languages = args.filter(isLanguage), lines = args.filter((a) => /^\w\w-(\d-\d|[a-z]+-[a-z]+)$/.test(a));
const TAKES = 3, AT_ONCE = 3, GOOD = .8, MOTHER = "suman_hi_companion"; // a grown-up voice for what is said at home

const bare = (s: string) => s.normalize("NFC").replace(/[\s,।.!?…\-–—'’]/g, "");
/** How much of the text was heard, 0 to 1, by edit distance. */
function close(a: string, b: string) {
  const x = [...bare(a)], y = [...bare(b)];
  let row = y.map((_, i) => i + 1);
  x.forEach((c, i) => { let left = i + 1, up = i; row = row.map((d, j) => { const v = Math.min(left + 1, d + 1, up + (c === y[j] ? 0 : 1)); up = d; left = v; return v; }); });
  return 1 - (row.at(-1) ?? 0) / Math.max(x.length, y.length, 1);
}

type Job = { l: (typeof LANGUAGE_LIST)[number]; part: Acted; file: string; speaker?: string };
const jobs = LANGUAGE_LIST.flatMap((l): Job[] => [...ready(l).flatMap((s) => s.parts.map((part, i) => ({ l, part, file: `public${s.files![i]}` }))),
  ...SCENE_LIST.flatMap((s) => FEELINGS.map(({ id }) => ({ l, part: { text: SCENES[s].said[l], feel: id }, file: `public${recording(l, s, id)}`, speaker: MOTHER }))),
  ...spoken(l).map((x) => ({ ...x, l, file: `public${x.file}` }))])
  .filter(({ l, file }) => { const id = basename(file, ".mp3"); return lines.length || languages.length ? lines.includes(id) || (languages.includes(l) && !existsSync(file)) : !existsSync(file); });

async function one({ l, part, file, speaker }: Job) {
  let best = { score: -1, heard: "", audio: Buffer.alloc(0) };
  for (let i = 0; i < TAKES && best.score < GOOD; i++) {
    const { audio, acted } = await perform(part, l, speaker);
    if (!acted) { await new Promise((r) => setTimeout(r, 5000)); continue; }
    const listen = (): Promise<string> => hearRepeat(new File([new Uint8Array(audio)], "take.mp3", { type: "audio/mpeg" }), l)
      .catch(async (e: Error) => { if (!/busy|429/.test(e.message)) throw e; await new Promise((r) => setTimeout(r, 5000)); return listen(); }); // the limit is per minute
    const heard = await listen(), score = close(part.text, heard);
    if (score > best.score) best = { score, heard, audio };
  }
  if (best.score < 0) return console.log(`${file}: the acting voice did not answer`);
  writeFileSync(`${file}.take`, best.audio);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "mp3", "-i", `${file}.take`, "-ac", "1", "-b:a", "40k", "-map_metadata", "-1", file]);
  rmSync(`${file}.take`);
  console.log(`${best.score < GOOD ? "LOW " : ""}${file} ${best.score.toFixed(2)}${best.score < GOOD ? `\n  ${part.text}\n  ${best.heard}` : ""}`);
}
for (const to of ["public/stories", "public/feelings", "public/quick"]) mkdirSync(to, { recursive: true });
Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let job; (job = jobs.shift());) await one(job); })).catch((e) => { console.error(e); process.exitCode = 1; });
