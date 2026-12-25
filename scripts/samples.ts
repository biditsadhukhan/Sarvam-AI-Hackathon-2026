/**
 * Makes public/samples: the example sentence of each language, said by Bulbul, for "Try an example" on the landing page.
 * Run it again after changing an example in lib/mirror/speech.ts.
 *
 *   npm run samples -- hi ta     (needs SARVAM_API_KEY; every language when none is named, 10 calls)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { isLanguage, LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { example } from "@/lib/mirror/speech";
import { sarvam } from "@/lib/server";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
const asked = process.argv.slice(2).filter(isLanguage);

async function main() {
  mkdirSync("public/samples", { recursive: true });
  await Promise.all((asked.length ? asked : LANGUAGE_LIST).map(async (l) => {
    const text = example(l).map((w) => w.text.replace("-", "")).join(" "); // "office-এ" is written so only on the screen
    const { audios } = await sarvam("/text-to-speech", { text, language_code: LANGUAGES[l].code, model: "bulbul:v4-flash", speaker: LANGUAGES[l].voice, output_audio_codec: "mp3" });
    writeFileSync(`public/samples/${l}.mp3`, Buffer.from(audios[0], "base64"));
    console.log(`${LANGUAGES[l].en}: ${text}`);
  }));
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
