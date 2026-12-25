import type { Language } from "@/lib/game/languages";

/** The longest message the check takes. */
export const LONGEST = 900;
/** The longest photo the server takes. The browser makes every photo smaller than this first. */
export const MAX_PHOTO = 3_000_000;

export type Block = { text?: string; layout_tag?: string; reading_order?: number };
/** Document AI describes a picture in words of its own. Those are not on the page, so they stay out. */
const NOT_TEXT = /image|photo|chart|diagram|figure|logo|signature|stamp|advert|page-number|folio/;
const DANDA = new Set<Language>(["hi", "bn", "od", "pa"]);

const unescape = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, n: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " })[n]!);
/** A table as one line for each row: "टिटनेस: 16 सप्ताह". */
const rows = (html: string) => [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((r) => {
  const cells = [...r[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => c[1].replace(/<[^>]*>/g, " ").trim()).filter(Boolean);
  return cells.length === 2 ? cells.join(": ") : cells.join(", ");
});

/** The lines of a block. In a paragraph a line break is only where the page was too narrow, unless a sentence ended or a new point begins. */
const lined = (text: string, tag = "") => (tag === "paragraph" ? text.replace(/(?<![।॥.?!:])[ \t]*\n(?!\s*([•●▪◦*#·-]|\p{N}+[.)]))/gu, " ") : text).split("\n");

/** The words of a page that was read, in order, with one sentence or heading on each line. */
export function page(blocks: Block[], language: Language) {
  const lines = blocks.filter((b) => b.text && !NOT_TEXT.test(b.layout_tag ?? "")).sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
    .flatMap((b) => (/<t[rdh][\s>]/.test(b.text!) ? rows(b.text!) : lined(b.text!.replace(/<[^>]*>/g, " "), b.layout_tag)));
  return lines.map((l) => unescape(l).normalize("NFC").replace(/^[\s•●▪◦*#·-]+/, "").replace(/\s+/g, " ").replace(/ ([।,.?!])/g, "$1").trim())
    .filter((l) => /\p{L}/u.test(l))
    .map((l) => (/[।॥.?!:]$/.test(l) ? l : l + (DANDA.has(language) && !english(l) ? "।" : "."))).join("\n");
}

/** Whether a text has only Latin letters: English, or an Indian language typed in English letters. */
export const english = (s: string) => /\p{Script=Latin}/u.test(s) && !/[^\P{L}\p{Script=Latin}]/u.test(s);

/** A full stop after initials ends no sentence: "ओ.आर.एस. का घोल". */
export const sentences = (s: string) => s.split(/(?<=[।॥?!])\s*|(?<=\.)(?<!\.[\p{L}\p{M}]{1,4}\.)\s+|\n+/u).map((x) => x.trim()).filter((x) => /\p{L}/u.test(x));

/** As many whole sentences as the message box holds. */
export function fit(text: string, max = LONGEST): { text: string; cut: boolean } {
  if (text.length <= max) return { text, cut: false };
  const part = text.slice(0, max), end = Math.max(...["।", "॥", "?", "!", "\n", ". "].map((c) => part.lastIndexOf(c)));
  return { text: part.slice(0, end > 0 ? end + 1 : max).trim(), cut: true };
}
