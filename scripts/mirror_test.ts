/**
 * Checks the language mirror on sentences whose English words are known: Bulbul says each one, Saaras writes it down, the mirror sorts it.
 *
 *   npm run mirror-test     (needs SARVAM_API_KEY; about 70 short calls, 1 minute)
 *   npm run mirror-test -- all     one sentence, the example on the mirror's first screen, in each of the other languages
 */
import bank from "@/data/game-words.json";
import { hear } from "@/lib/game/hear";
import type { Item } from "@/lib/game/judge";
import { LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";
import { mirror } from "@/lib/mirror/ask";
import { count, loans } from "@/lib/mirror/read";
import { example } from "@/lib/mirror/speech";
import { sarvam } from "@/lib/server";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
/** What is said, and how many of its words came from English. */
const SAID: [string, number][] = [
  ["আজ সকালে অফিসে যাওয়ার সময় বাসটা লেট করল, তাই আমি একটা ট্যাক্সি নিলাম আর মিটিংয়ে পৌঁছলাম দশটায়।", 5],
  ["আমার ঘরে একটা টেবিল আছে, দুটো চেয়ার আছে, আর জানালার পাশে একটা কম্পিউটার রাখা আছে।", 3],
  ["ছোটবেলায় স্কুলে আমাদের টিচার খুব স্ট্রিক্ট ছিলেন, কিন্তু হাসপাতালের পাশের মাঠে আমরা ফুটবল খেলতাম।", 5],
  ["উইকেন্ডে আমি বন্ধুদের সঙ্গে মুভি দেখতে যাই। কলকাতায় ট্রাফিক খুব বাজে, অ্যাকচুয়ালি আমি একদম এনজয় করি না।", 5],
  ["মা রান্নাঘরে মাছের ঝোল রাঁধছিলেন আর বাবা বারান্দায় বসে খবরের কাগজ পড়ছিলেন।", 0],
  ["গতকাল ডাক্তারের কাছে গিয়েছিলাম, তিনি বললেন রোজ সকালে আধ ঘণ্টা হাঁটতে আর চিনি কম খেতে।", 1],
  ["আমার মোবাইলের চার্জ শেষ, তাই পাশের দোকান থেকে একটা চার্জার কিনে আনলাম, দাম নিল তিনশো টাকা।", 3],
  ["চাবিটা আলমারির ভেতরে আছে, কামিজ আর তোয়ালে সাবানের পাশে রাখো, বালতিতে জল ভরে দাও।", 0],
  ["শান্তিনিকেতনে পৌষমেলায় গিয়েছিলাম সুমনের সঙ্গে, খুব মজা হয়েছিল, বাউল গান শুনলাম আর পিঠে খেলাম।", 0],
  ["আমি বেসিক্যালি একটা সফটওয়্যার কোম্পানিতে চাকরি করি, বস খুব ভালো, কিন্তু ডেডলাইনের প্রেশার অনেক বেশি।", 6],
];

async function one([text, want, language = "bn"]: [string, number, Language?]) {
  const { audios } = await sarvam("/text-to-speech", { text, language_code: LANGUAGES[language].code, model: "bulbul:v4-flash", speaker: LANGUAGES[language].voice, output_audio_codec: "wav" });
  const heard = await hear(new File([Buffer.from(audios[0], "base64")], "say.wav", { type: "audio/wav" }), language);
  const began = Date.now(), words = await mirror(heard, language, bank[language] as Item[]), n = count(words), en = words.filter((w) => w.kind === "loan" && w.from === "en").length;
  const ok = en <= want && en + n.unsure >= want;
  console.log(`${ok ? "ok " : "BAD"} ${en} English, ${n.unsure} unsure, should be ${want}; ${n.percent}%, ${((Date.now() - began) / 1000).toFixed(1)}s: ${heard}\n      ${loans(words).map((w) => `${w.said} [${w.from}] → ${w.swap ? `${w.swap.text} (${w.swap.roman})${w.swap.bank ? "*" : ""}` : "-"}`).join(", ")}${n.unsure ? ` | unsure: ${words.filter((w) => w.kind === "unsure").map((w) => w.text).join(" ")}` : ""}`);
  return ok;
}
async function main() {
  const left: [string, number, Language?][] = process.argv[2] === "all"
    ? LANGUAGE_LIST.filter((l) => l !== "bn").map((l) => [example(l).map((w) => w.text.replace("-", "")).join(" "), 3, l]) : [...SAID], done: boolean[] = [];
  await Promise.all([1, 2, 3].map(async () => { for (let s; (s = left.shift());) done.push(await one(s)); }));
  console.log(`\n${done.filter(Boolean).length} of ${done.length} sentences sorted right. * is from the word bank.`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
