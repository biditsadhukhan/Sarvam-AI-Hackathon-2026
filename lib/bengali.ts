import data from "@/data/words.json";

export const nfc = (s: string) => s.normalize("NFC");
export const LETTERS = data.letters.map(nfc);
export const STARTERS = data.starters.map((s) => ({ letter: nfc(s.letter), words: s.words.map(nfc), rhyme: nfc(s.rhyme) }));
const VOWELS = "অআইঈউঊঋএঐওঔ";

/** The word starts with the letter's own sound: a consonant may not carry a vowel sign, conjunct or dot. */
export function fits(letter: string, word: string) {
  const w = nfc(word);
  return LETTERS.includes(letter) && w.length > 1 && w.length <= 14 && w[0] === letter &&
    /^[\u0980-\u09e3]+$/.test(w) && !/[\u09bc\u09be-\u09cd\u09d7]/.test(w[1]) &&
    (VOWELS.includes(letter) || !/[\u0981-\u0983]/.test(w[1]));
}

export const phrase = (word: string) => `${word[0]}-${VOWELS.includes(word[0]) ? "তে" : "এ"} ${word}`;

/** Letters a small child cannot tell apart by ear are never offered together in the Find game. */
const ALIKE = ["ইঈ", "উঊ", "অওঔঐ", "এঐ", "ঋর", "জযঝ", "শষসছ", "কখ", "গঘ", "চছ", "টঠতথ", "ডঢদধ", "পফ", "বভ", "নম", "নল"];
export function findChoices(letter: string, known: string[], count: number) {
  const apart = (a: string, b: string) => a !== b && !ALIKE.some((g) => g.includes(a) && g.includes(b));
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const picked = [letter];
  for (const l of [...shuffle(known), ...shuffle(STARTERS.map((s) => s.letter))])
    if (picked.length < count && picked.every((p) => apart(p, l))) picked.push(l);
  return shuffle(picked);
}

// Endings a noun commonly takes in a sentence: কলাটা, কলার, জলে, বইগুলো.
export const ENDINGS = ["গুলোকে", "গুলোর", "গুলো", "গুলি", "টাকে", "টার", "টায়", "টাতে", "টা", "টিকে", "টির", "টি", "দের", "রা", "য়ের", "ের", "কে", "তে", "য়", "র", "ে"].map(nfc);
const SKIP = new Set("আজ আজকে আর আমি আমরা আমার আবার আছে আগে আসে এক একটা একটি একটু একা এই এখন এর এসে এবং ও ওর ওকে ওই কত করে করেছে কখন কম খুব তখন তবে থেকে পর পরে বলে বলেছে বলল মত মতো যখন সব সবাই সঙ্গে সময় হয় হয়ে হয়েছে হল হলো অনেক ইচ্ছে উঠে".split(" ").map(nfc));

/** Words of the note that could stand on a page, by letter; each inner list holds forms of one spoken word. */
export function wordsInNote(note: string) {
  const byLetter = new Map<string, string[][]>();
  const seen = new Set<string>();
  for (const token of nfc(note).split(/[^\u0980-\u09e3]+/)) {
    const forms = [token, ...ENDINGS.filter((e) => token.endsWith(e)).map((e) => token.slice(0, -e.length))]
      .filter((f) => !SKIP.has(f) && !SKIP.has(token) && fits(f[0], f));
    if (!forms.length || forms.some((f) => seen.has(f))) continue;
    forms.forEach((f) => seen.add(f));
    byLetter.set(token[0], [...(byLetter.get(token[0]) ?? []), forms]);
  }
  return byLetter;
}
