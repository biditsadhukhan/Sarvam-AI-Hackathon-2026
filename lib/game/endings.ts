import { ENDINGS } from "@/lib/bengali";

/**
 * Endings a noun takes in speech, by script: টেবিলে, टेबलावर, టేబుల్‌లో, டேபிளில். `cut` is a last letter that drops before one.
 * Hindi keeps such words apart, so the Devanagari list is Marathi's; the forms it allows are not Hindi words.
 */
const RULES: { letters: RegExp; cut?: RegExp; endings: string[] }[] = [
  { letters: /[\u0980-\u09ff]/, endings: ENDINGS },
  { letters: /[\u0900-\u097f]/, cut: /ा$/, endings: `त ात ेत वर ावर ेवर ने ाने ेने ला ाला ेला चा ची चे ाचा ाची ाचे ेचा ेची ेचे ांनी ांना ांचा ांची ांचे
    मध्ये ामध्ये ेमध्ये जवळ ाजवळ ेजवळ वरून ावरून तून ातून शी ाशी`.split(/\s+/) },
  { letters: /[\u0c00-\u0c7f]/, cut: /[ంు్]$/, endings: `ు లో లోని లోకి తో ని ను కి కు పై లు ల లను లలో ులో ుతో ుని ును ుకి ుకు ుపై ులు ుల ముంది ముందా ాన్ని ానికి ాలు ాల ాలను`.split(/\s+/) },
  { letters: /[\u0b80-\u0bff]/, cut: /(ம்|்|ு)$/, endings: `ு ை ில் ின் ுக்கு ிலிருந்து ுடன் ுகள் யை யில் யின் க்கு யிலிருந்து யுடன் கள் வை வில் வின் த்தை த்தில் த்தின் த்துக்கு த்திலிருந்து ங்கள்`.split(/\s+/) },
];

/** Whether the heard word is this form, whole or with an ending. Both are folded already, and so must the endings be. */
export function endingsFor(fold: (s: string) => string) {
  const rules = RULES.map((r) => ({ ...r, endings: new Set(r.endings.map(fold)) }));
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
