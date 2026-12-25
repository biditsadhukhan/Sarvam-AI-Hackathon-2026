/** What each language of the game needs. `bn` and `inBn` are "Hindi" and "in Hindi" for the screens in Bengali. Another language also needs words, lines, prompts, and its own look at `fold` in judge.ts and at endings.ts. */
export const LANGUAGES = {
  bn: { code: "bn-IN", name: "বাংলা", en: "Bengali", bn: "বাংলা", inBn: "বাংলায়", script: "বাংলা", sample: { text: "কেদারা", roman: "kedara" }, voice: "roopa_bn_conversational", letters: "\\u0980-\\u09ff" },
  hi: { code: "hi-IN", name: "हिन्दी", en: "Hindi", bn: "হিন্দি", inBn: "হিন্দিতে", script: "देवनागरी", sample: { text: "कुर्सी", roman: "kursi" }, voice: "shreya_hi_conversational", letters: "\\u0900-\\u097f" },
  mr: { code: "mr-IN", name: "मराठी", en: "Marathi", bn: "মারাঠি", inBn: "মারাঠিতে", script: "देवनागरी", sample: { text: "खुर्ची", roman: "khurchi" }, voice: "ishita_mr_conversational", letters: "\\u0900-\\u097f" },
  te: { code: "te-IN", name: "తెలుగు", en: "Telugu", bn: "তেলুগু", inBn: "তেলুগুতে", script: "తెలుగు", sample: { text: "కుర్చీ", roman: "kurchi" }, voice: "pooja_te_conversation", letters: "\\u0c00-\\u0c7f" },
  ta: { code: "ta-IN", name: "தமிழ்", en: "Tamil", bn: "তামিল", inBn: "তামিলে", script: "தமிழ்", sample: { text: "நாற்காலி", roman: "naarkaali" }, voice: "vijay_ta_narration", letters: "\\u0b80-\\u0bff" },
} as const;
export type Language = keyof typeof LANGUAGES;
export const isLanguage = (x: unknown): x is Language => typeof x === "string" && Object.hasOwn(LANGUAGES, x);
