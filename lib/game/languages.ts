/** What each language of the game needs. Another language also needs words, lines, and its own look at `fold` in judge.ts. */
export const LANGUAGES = {
  bn: { code: "bn-IN", name: "বাংলা", en: "Bengali", script: "বাংলা", sample: { text: "কেদারা", roman: "kedara" }, voice: "roopa_bn_conversational", letters: "\\u0980-\\u09ff" },
  hi: { code: "hi-IN", name: "हिन्दी", en: "Hindi", script: "देवनागरी", sample: { text: "कुर्सी", roman: "kursi" }, voice: "shreya_hi_conversational", letters: "\\u0900-\\u097f" },
} as const;
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (x: unknown): x is Language => typeof x === "string" && Object.hasOwn(LANGUAGES, x);
