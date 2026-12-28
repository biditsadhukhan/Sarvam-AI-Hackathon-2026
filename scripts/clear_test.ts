/**
 * Has the agent word the formal examples more simply, and reports how many it handed over, in how many rounds, and how long it took. Read the texts yourself: the checks are made by the
 * same models. Claude wrote the examples.
 *
 *   npm run clear-test -- hi ta     (needs SARVAM_API_KEY; every language when none is named, about 40 calls for each text)
 */
import { makeClear } from "@/lib/explain/agent";
import type { Step } from "@/lib/explain/draft";
import { example } from "@/lib/explain/topics";
import { isLanguage, LANGUAGE_LIST, type Language } from "@/lib/game/languages";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
const asked = process.argv.slice(2).filter(isLanguage), jobs = (asked.length ? asked : LANGUAGE_LIST).flatMap((l) => (["patient", "grandmother"] as const).map((w) => [l, w] as const));
let clear = 0, none = 0;
async function one([language, who]: readonly [Language, "patient" | "grandmother"]) {
  const text = example(language, who)!.formal, began = Date.now(), log: string[] = [];
  await makeClear(text, language, who, (s: Step) => {
    if (s.step === "draft") log.push(`  ${s.round} ${s.text}`);
    if (s.step === "check") log.push(`    hard: ${s.hard.join(", ") || "-"} | lost: ${s.lost.join(" / ") || "-"} | added: ${s.added.join(" / ") || "-"} | numbers ${s.numbers ? "same" : "CHANGED"}`);
    if (s.step === "listen") log.push(`    she says: ${s.say} | missed: ${s.missed.join(" / ") || "-"}`);
    if (s.step === "done") { if (s.clear) clear++; if (!s.text) none++; log.push(`  => ${s.clear ? "clear" : s.text ? "safe, not all clear" : "nothing handed over"} (${s.round}) ${s.english ?? ""}`); }
  }, began + 38_000).catch((e: Error) => { none++; log.push(`  => failed: ${e.message}`); });
  console.log(`${language} ${who}, ${((Date.now() - began) / 1000).toFixed(0)} s\n  0 ${text}\n${log.join("\n")}`);
}
const queue = [...jobs];
Promise.all([0].map(async () => { for (let j; (j = queue.shift()); ) await one(j); })).then(() => console.log(`${clear} of ${jobs.length} clear, ${jobs.length - clear - none} safe but not all clear, ${none} nothing handed over`));
