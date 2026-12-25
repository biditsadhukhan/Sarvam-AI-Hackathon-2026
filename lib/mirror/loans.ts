import LOANS from "@/data/loans.json";
import { fold, is, type Form } from "@/lib/game/judge";
import type { Language } from "@/lib/game/languages";

/** Where a borrowed word came from: English; Persian, Arabic or Turkish (most came to India together, in Persian); Portuguese; another Indian language; anywhere else. */
export const ORIGINS = ["en", "fa", "pt", "in", "xx"] as const;
export type Origin = (typeof ORIGINS)[number];
type Loan = { text: string; from: Origin; native?: Form };

const all = (language: Language) => LOANS[language] as Loan[];
/** A well-known borrowed word, whole or with an ending. Two letters and an ending make too many other words: চা is tea, but চার is four. */
export function loan(word: string, language: Language) {
  const said = fold(word);
  return all(language).find((l) => fold(l.text) === said) ?? all(language).find((l) => fold(l.text).length > 2 && is(said, fold(l.text)));
}
/** A native word to offer. A borrowed one, like দেরি for "late", gives way to the older word when that is known, and is not offered otherwise. */
export function older(form: Form, language: Language): Form | undefined {
  const had = loan(form.text, language);
  return had ? had.native : form;
}
/** A few of a language's old loans, or of its own words, to show a model where the line is. */
export const some = (language: Language, from: Origin) => all(language).filter((l) => l.from === from).slice(0, 4).map((l) => l.text).join(", ");
/** For the landing page: words few would guess were borrowed, such as জানালা, with their older words. Portuguese and Indian ones come first. */
export function surprises(language: Language, max = 5) {
  const known = all(language).filter((l): l is Loan & { native: Form } => !!l.native), few = (l: Loan) => (l.from === "fa" || l.from === "en" ? 1 : 0);
  return known.sort((a, b) => few(a) - few(b)).filter((l, i, list) => list.findIndex((x) => x.native.text === l.native.text) === i).slice(0, max);
}
