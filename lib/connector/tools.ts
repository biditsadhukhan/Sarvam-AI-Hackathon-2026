import "server-only";
import { explain } from "@/lib/explain/ask";
import { BY, isListener, LISTENERS, once } from "@/lib/explain/find";
import { isLanguage, LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";
import { put, same } from "@/lib/message/ask";
import { english, LONGEST, sentences } from "@/lib/message/text";
import { split } from "@/lib/mirror/read";

/** Something the agent did wrong and can put right. Its text goes back to the agent; other errors do not. */
export class Wrong extends Error {}

const MOST = 1800, MOST_WORDS = 150, MOST_SENTENCES = 20;
const language = { type: "string", enum: LANGUAGE_LIST, description: `The Indian language: ${LANGUAGE_LIST.map((l) => `${l} = ${LANGUAGES[l].en}`).join(", ")}.` };
const text = (description: string, maxLength: number) => ({ type: "string", minLength: 1, maxLength, description });

function messageOf(x: unknown, name: string, max: number) {
  const s = typeof x === "string" ? x.normalize("NFC").trim() : "";
  if (!s) throw new Wrong(`"${name}" is empty.`);
  if (s.length > max) throw new Wrong(`"${name}" has ${s.length} characters and the most is ${max}. Send it in parts, cut between sentences.`);
  return s;
}
function languageOf(x: unknown): Language {
  if (!isLanguage(x)) throw new Wrong(`"language" must be one of: ${LANGUAGE_LIST.join(", ")}.`);
  return x;
}

type Args = Record<string, unknown>;
type Tool = { title: string; description: string; inputSchema: object; run: (a: Args) => Promise<object> };

/** What an agent in Cowork, or in any other app that speaks MCP, can ask of this app. None of them stores or changes anything. */
export const TOOLS: Record<string, Tool> = {
  find_hard_words: {
    title: "Find hard words",
    description: "Finds the words in a message that a given listener in India may not understand, with easier everyday words where a safe one is known. Call it before you simplify a message, and again on your new version. The message must be in the letters of the language; for English use put_in_language first.",
    inputSchema: { type: "object", additionalProperties: false, required: ["text", "language", "listener"], properties: {
      text: text(`The message, at most ${MOST_WORDS} words.`, LONGEST), language,
      listener: { type: "string", enum: LISTENERS, description: "patient = a villager hearing health advice; grandmother = an elder who knows no English; customer = someone buying insurance for the first time; news = radio listeners, for whom formal words stay and English words go." } } },
    async run(a) {
      const l = languageOf(a.language), said = messageOf(a.text, "text", LONGEST);
      if (!isListener(a.listener)) throw new Wrong(`"listener" must be one of: ${LISTENERS.join(", ")}.`);
      if (english(said)) throw new Wrong(`This message has no ${LANGUAGES[l].en} letters. Call put_in_language first, then check its result.`);
      const n = split(said, l).length;
      if (n > MOST_WORDS) throw new Wrong(`The message has ${n} words and the most is ${MOST_WORDS}. Send it in parts, cut between sentences.`);
      const { hard, explained } = await explain(said, l, a.listener);
      return { hard_words: once(hard).map((h) => ({ word: h.said, easier: h.easy?.text ?? null, easier_in_english_letters: h.easy?.roman ?? null, source: h.easy ? BY[h.by] : null })),
        ...(a.listener === "customer" && { already_explained: explained }),
        note: (a.listener === "customer" ? "These terms stand in the policy: keep each one and add what it means. " : "") + "Where easier is null no safe replacement is known: keep the word and say what it means. Suggestions can be wrong; a speaker of the language should check them." };
    },
  },
  put_in_language: {
    title: "Put a message in an Indian language",
    description: "Turns an English message into everyday words of an Indian language, or changes a message typed in English letters (\"roz ek goli\") into the language's own letters.",
    inputSchema: { type: "object", additionalProperties: false, required: ["text", "language"], properties: { text: text("English, or the language typed in English letters.", LONGEST), language } },
    async run(a) {
      const l = languageOf(a.language), said = messageOf(a.text, "text", LONGEST);
      if (!english(said)) throw new Wrong("This message already has Indian letters. This tool takes English letters only.");
      const out = await put(said, l);
      return { text: out.text, how: out.from === "english" ? "translated from English" : "changed letters only", complete: !out.cut,
        ...(out.looks && { warning: `The message looks like ${LANGUAGES[out.looks].en}, not ${LANGUAGES[l].en}.` }) };
    },
  },
  compare_versions: {
    title: "Compare two versions of a message",
    description: "Checks that a simpler version still says everything the first one said, such as every dose, number and warning, and gives both in English. Always call it after you translate or reword a message, with the very first message as before (it may be English), and put back whatever it lists as lost.",
    inputSchema: { type: "object", additionalProperties: false, required: ["before", "after", "language"], properties: {
      before: text(`The first message, at most ${MOST_SENTENCES} sentences.`, MOST), after: text("The new version.", MOST), language: { ...language, description: `${language.description} The language of the new version.` } } },
    async run(a) {
      const l = languageOf(a.language), before = messageOf(a.before, "before", MOST), after = messageOf(a.after, "after", MOST);
      const n = sentences(before).length;
      if (!n) throw new Wrong('"before" has no sentence in it.');
      if (n > MOST_SENTENCES) throw new Wrong(`"before" has ${n} sentences and the most is ${MOST_SENTENCES}. Compare it in parts.`);
      const out = await same(before, after, l);
      return { nothing_lost: !out.lost.length, may_be_lost: out.lost, before_in_english: out.before, after_in_english: out.now,
        note: "This check can miss a change. A person who knows the subject must read the new version before it is used." };
    },
  },
};
