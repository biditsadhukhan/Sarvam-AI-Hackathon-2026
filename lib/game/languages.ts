import NAMES from "@/data/language-names.json";

/**
 * The languages to learn: every Indian language Bulbul has a voice for. `code` is Sarvam's name for it and `tag` the browser's.
 * Another language also needs its letters, words, lines and prompts in data/ and prompts.ts, and a look at `fold` in judge.ts and at endings.ts.
 */
export const LANGUAGES = {
  hi: { code: "hi-IN", tag: "hi", name: "हिन्दी", en: "Hindi", script: "देवनागरी", sample: { text: "कुर्सी", roman: "kursi" }, voice: "shreya_hi_conversational", letters: "\\u0900-\\u097f" },
  bn: { code: "bn-IN", tag: "bn", name: "বাংলা", en: "Bengali", script: "বাংলা", sample: { text: "কেদারা", roman: "kedara" }, voice: "roopa_bn_conversational", letters: "\\u0980-\\u09ff" },
  mr: { code: "mr-IN", tag: "mr", name: "मराठी", en: "Marathi", script: "देवनागरी", sample: { text: "खुर्ची", roman: "khurchi" }, voice: "ishita_mr_conversational", letters: "\\u0900-\\u097f" },
  te: { code: "te-IN", tag: "te", name: "తెలుగు", en: "Telugu", script: "తెలుగు", sample: { text: "కుర్చీ", roman: "kurchi" }, voice: "pooja_te_conversation", letters: "\\u0c00-\\u0c7f" },
  ta: { code: "ta-IN", tag: "ta", name: "தமிழ்", en: "Tamil", script: "தமிழ்", sample: { text: "நாற்காலி", roman: "naarkaali" }, voice: "vijay_ta_narration", letters: "\\u0b80-\\u0bff" },
  gu: { code: "gu-IN", tag: "gu", name: "ગુજરાતી", en: "Gujarati", script: "ગુજરાતી", sample: { text: "ખુરશી", roman: "khurshi" }, voice: "pooja_gu_conversational", letters: "\\u0a80-\\u0aff" },
  kn: { code: "kn-IN", tag: "kn", name: "ಕನ್ನಡ", en: "Kannada", script: "ಕನ್ನಡ", sample: { text: "ಕುರ್ಚಿ", roman: "kurchi" }, voice: "chaitra_kn_conversation", letters: "\\u0c80-\\u0cff" },
  ml: { code: "ml-IN", tag: "ml", name: "മലയാളം", en: "Malayalam", script: "മലയാളം", sample: { text: "കസേര", roman: "kasera" }, voice: "nimisha_ml_companion", letters: "\\u0d00-\\u0d7f" },
  od: { code: "od-IN", tag: "or", name: "ଓଡ଼ିଆ", en: "Odia", script: "ଓଡ଼ିଆ", sample: { text: "ଚଉକି", roman: "chauki" }, voice: "rashmita_or_companion", letters: "\\u0b00-\\u0b7f" },
  pa: { code: "pa-IN", tag: "pa", name: "ਪੰਜਾਬੀ", en: "Punjabi", script: "ਗੁਰਮੁਖੀ", sample: { text: "ਕੁਰਸੀ", roman: "kursi" }, voice: "anand_pa_conversation", letters: "\\u0a00-\\u0a7f" },
} as const;
export type Language = keyof typeof LANGUAGES;
export const LANGUAGE_LIST = Object.keys(LANGUAGES) as Language[];
export const isLanguage = (x: unknown): x is Language => typeof x === "string" && Object.hasOwn(LANGUAGES, x);

/** The languages of the screens: English and every language to learn. */
export type Screens = Language | "en";
export const isScreens = (x: unknown): x is Screens => x === "en" || isLanguage(x);
/** "Hindi" on English screens, "হিন্দি" on Bengali ones. From Unicode's own list, kept in data/ because browsers leave some of them out. */
export function nameIn(screens: Screens, language: Language): string {
  if (screens === language) return LANGUAGES[language].name;
  return screens === "en" ? LANGUAGES[language].en : (NAMES[screens] as Partial<Record<Language, string>>)[language]!;
}
