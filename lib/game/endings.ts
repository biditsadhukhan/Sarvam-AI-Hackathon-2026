import type { Language } from "./languages";

/** `cut` is a last letter that drops before an ending. */
type Rule = { letters: RegExp; cut?: RegExp; endings: string[] };
const list = (s: string) => s.normalize("NFC").split(/\s+/);
/**
 * Endings a noun takes in speech, by script: টেবিলে, टेबलावर, టేబుల్‌లో, டேபிளில், ટેબલમાં, ಮೇಜಿನಲ್ಲಿ, മേശയിൽ, ଟେବୁଲରେ.
 * Hindi keeps such words apart, so the Devanagari list is Marathi's; the forms it allows are not Hindi words. Punjabi has only its plurals here.
 */
const DEVANAGARI: Rule = { letters: /[\u0900-\u097f]/, cut: /ा$/, endings: list(`त ात ेत वर ावर ेवर ने ाने ेने ला ाला ेला चा ची चे ाचा ाची ाचे ेचा ेची ेचे ांनी ांना ांचा ांची ांचे
    मध्ये ामध्ये ेमध्ये जवळ ाजवळ ेजवळ वरून ावरून तून ातून शी ाशी`) };
const RULES: Record<Language, Rule> = {
  hi: DEVANAGARI, mr: DEVANAGARI,
  bn: { letters: /[\u0980-\u09ff]/, endings: list("গুলোকে গুলোর গুলো গুলি টাকে টার টায় টাতে টা টিকে টির টি দের রা য়ের ের কে তে য় র ে") },
  te: { letters: /[\u0c00-\u0c7f]/, cut: /[ంు్]$/, endings: list(`ు లో లోని లోకి తో ని ను కి కు పై లు ల లను లలో ులో ుతో ుని ును ుకి ుకు ుపై ులు ుల ముంది ముందా ాన్ని ానికి ాలు ాల ాలను`) },
  ta: { letters: /[\u0b80-\u0bff]/, cut: /(ம்|்|ு)$/, endings: list(`ு ை ில் ின் ுக்கு ிலிருந்து ுடன் ுகள் யை யில் யின் க்கு யிலிருந்து யுடன் கள் வை வில் வின் த்தை த்தில் த்தின் த்துக்கு த்திலிருந்து ங்கள்`) },
  gu: { letters: /[\u0a80-\u0aff]/, cut: /(ો|ું)$/, endings: list("માં ને નો ની નું ના થી પર ઓ ો ા ાને ાનો ાની ાનું ાના ામાં ાથી ાઓ ે") },
  kn: { letters: /[\u0c80-\u0cff]/, cut: /[ು್]$/, endings: list("ು ನ್ನು ವನ್ನು ಯನ್ನು ಅನ್ನು ಗೆ ಕ್ಕೆ ದ ಯ ವು ದಲ್ಲಿ ಯಲ್ಲಿ ದಿಂದ ಯಿಂದ ಗಳು ಗಳ ಗಳನ್ನು ಿನ ಿನಲ್ಲಿ ಿನಿಂದ ಿಗೆ ಿಗೆ ನಲ್ಲಿ ುಗಳು ುಗಳನ್ನು") },
  ml: { letters: /[\u0d00-\u0d7f]/, cut: /(ം|്|ു)$/, endings: list("ു ും യും വും ിൽ ിന് ിന്റെ ിനെ ിലേക്ക് യിൽ യുടെ യെ യ്ക്ക് യിലേക്ക് ത്തിൽ ത്തിന് ത്തിന്റെ ത്തിലേക്ക് ങ്ങൾ കൾ ുകൾ") },
  od: { letters: /[\u0b00-\u0b7f]/, endings: list("ଟି ଟା ଟିଏ ଟାଏ ଟିକୁ ଟାକୁ ଟିର ଟାର ଟିରେ ଟାରେ ର ରେ କୁ ରୁ ଗୁଡ଼ିକ ଗୁଡ଼ିକୁ ଗୁଡ଼ାକ") },
  pa: { letters: /[\u0a00-\u0a7f]/, cut: /ਾ$/, endings: list("ਾਂ ਆਂ ੇ ਿਆਂ ੋਂ") },
};

/** What is left of a word without each ending it could have. Some are not words. */
export const stems = (word: string, language: Language) => RULES[language].endings.filter((e) => word.endsWith(e)).map((e) => word.slice(0, -e.length));

/** Whether the heard word is this form, whole or with an ending. Both are folded already, and so must the endings be. */
export function endingsFor(fold: (s: string) => string) {
  const rules = [...new Set(Object.values(RULES))].map((r) => ({ ...r, endings: new Set(r.endings.map(fold)) }));
  return (heard: string, form: string) => {
    if (heard === form) return true;
    const rule = rules.find((r) => r.letters.test(form));
    if (!rule) return false;
    // Tamil often doubles the next word's first letter onto this one: ஸ்கூலுக்குப் போ.
    const said = heard.replace(/[கசதப]்$/, "");
    const after = (stem: string) => said.startsWith(stem) && rule.endings.has(said.slice(stem.length));
    return said === form || after(form) || (!!rule.cut && rule.cut.test(form) && after(form.replace(rule.cut, "")));
  };
}
