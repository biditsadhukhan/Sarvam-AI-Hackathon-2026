/**
 * Fills in the texts of the screens that a language does not have yet, with Sarvam. messages/bn.json has the full list; its keys are the English.
 * What is there already is left alone, so a native speaker's correction stays. To have a text done again, delete its line first.
 *
 *   npm run translate -- hi ta     (needs SARVAM_API_KEY; every language when none is named, about 150 calls, 4 minutes)
 */
import { readFileSync, writeFileSync } from "node:fs";
import bn from "@/messages/bn.json";
import { isLanguage, LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";
import { sarvam } from "@/lib/server";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
const asked = process.argv.slice(2).filter(isLanguage), BATCH = 20;
const parts = (s: string) => (s.match(/\{[^}]*\}/g) ?? []).sort().join();

/** The English, or the number, is often written out again in front. */
const last = (s: string) => s.split("|").at(-1)!.trim();

let next = 0;
async function ask(name: string, texts: string[]) {
  const system = `You translate the screens of a friendly app for learning Indian languages into ${name}. The user gives numbered texts: buttons, headings, instructions and error messages, in English and then in Bengali. The two say the same; where the English is short or could mean two things, the Bengali shows which is meant.
For each write one line: number | the text in ${name}, once
Rules:
- Everyday spoken ${name} in its own script, polite and short, as good apps write it. Not bookish.
- Buttons in English are commands to the app or the reader; use the polite form for the reader ("you").
- Never show whether the reader is a man or a woman; build the sentence another way.
${texts.some((t) => t.includes("{")) ? "- Copy every part in curly braces exactly, such as {language} or {word}. {language} becomes the name of a language, so build the sentence so that nothing is attached to it.\n" : ""}- Keep “quotes”, ×, …, · and Sarvam AI, Chrome, Safari, mp3, m4a, wav as they are. Leave nothing out and add nothing.
Write only the lines.`;
  for (let attempt = 0; ; attempt++) {
    const wait = next - Date.now();
    next = Math.max(next, Date.now()) + 1300;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      const out = await sarvam("/v2/chat/completions", { model: "sarvam-105b", temperature: 0.1 + attempt * 0.2, max_tokens: 3000, reasoning_effort: "none",
        messages: [{ role: "system", content: system }, { role: "user", content: texts.map((t, i) => `${i + 1} | ${t} | ${bn[t as keyof typeof bn]}`).join("\n") }] });
      const text = String(out.choices?.[0]?.message?.content ?? "").normalize("NFC").replace(/[ \t]*\|[ \t]*$/gm, "").trim(); // lines often end in one more |
      if (texts.length === 1) return new Map([[texts[0], last(text)]]); // the number is often left out here
      return new Map([...text.matchAll(/^\s*(\d+)\s*\|\s*(.+?)\s*$/gm)].map((m) => [texts[Number(m[1]) - 1], last(m[2])]));
    } catch (e) { if (attempt === 4) throw e; await new Promise((r) => setTimeout(r, 4000)); }
  }
}

async function one(language: Language) {
  const file = `messages/${language}.json`, name = LANGUAGES[language].en;
  const have: Record<string, string> = JSON.parse(readFileSync(file, "utf8"));
  const own = new RegExp(`[${LANGUAGES[language].letters}]`);
  const good = (en: string, text?: string) => !!text && parts(en) === parts(text) && !(language !== "bn" && /[\u0980-\u09ff]/.test(text)) && (own.test(text) || en.replace(/\{\w+\}/g, "").trim() === "") && !/[|\n]/.test(text) && text.length < en.length * 3 + 20;
  const save = () => writeFileSync(file, JSON.stringify(Object.fromEntries(Object.keys(bn).filter((k) => k in have).map((k) => [k, have[k]])), null, 1) + "\n");
  const missing = () => Object.keys(bn).filter((k) => !(k in have));
  for (const size of [BATCH, 3, 1]) {
    const left = missing(), jobs = Array.from({ length: Math.ceil(left.length / size) }, (_, i) => left.slice(i * size, (i + 1) * size));
    await Promise.all(jobs.map(async (texts) => { const got = await ask(name, texts); for (const en of texts) if (good(en, got.get(en))) have[en] = got.get(en)!; save(); }));
  }
  console.log(`${name}: ${Object.keys(have).length} of ${Object.keys(bn).length}${missing().length ? `, still missing: ${missing().join(" / ")}` : ""}`);
}
Promise.all((asked.length ? asked : LANGUAGE_LIST.filter((l) => l !== "bn")).map(one)).catch((e) => { console.error(e); process.exitCode = 1; });
