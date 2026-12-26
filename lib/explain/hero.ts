import type { Language } from "@/lib/game/languages";
import type { Word } from "@/lib/mirror/read";

/** One sentence the way a clinic writes it: "With high blood pressure, take the medicine regularly." [hard=everyday]. Claude wrote these and no native speaker has checked them. */
export const HERO: Record<Language, string> = {
  hi: "[उच्च रक्तचाप=हाई बीपी] हो तो [औषधि=दवा] [नियमित=रोज़] लें।",
  bn: "[উচ্চ রক্তচাপ=হাই প্রেশার] থাকলে [ঔষধ=ওষুধ] [নিয়মিত=রোজ] [সেবন করুন=খান]।",
  mr: "[उच्च रक्तदाब=हाय बीपी] असेल तर [औषध=गोळी] [नियमित=रोज] घ्या.",
  te: "[అధిక రక్తపోటు=బీపీ] ఉంటే [ఔషధం=మందు] [క్రమం తప్పకుండా=రోజూ] వేసుకోండి.",
  ta: "[உயர் இரத்த அழுத்தம்=பிபி] இருந்தால் [மருந்தை=மாத்திரையை] [தவறாமல்=தினமும்] சாப்பிடுங்கள்.",
  gu: "[ઉચ્ચ રક્તચાપ=હાઈ બીપી] હોય તો [ઔષધ=દવા] [નિયમિત=રોજ] લો.",
  kn: "[ಅಧಿಕ ರಕ್ತದೊತ್ತಡ=ಬಿಪಿ] ಇದ್ದರೆ [ಔಷಧಿ=ಮಾತ್ರೆ] [ನಿಯಮಿತವಾಗಿ=ದಿನಾ] ತೆಗೆದುಕೊಳ್ಳಿ.",
  ml: "[ഉയർന്ന രക്തസമ്മർദ്ദം=ബിപി] ഉണ്ടെങ്കിൽ [ഔഷധം=മരുന്ന്] [മുടങ്ങാതെ=ദിവസവും] കഴിക്കുക.",
  od: "[ଉଚ୍ଚ ରକ୍ତଚାପ=ହାଇ ବିପି] ଥିଲେ [ଔଷଧ=ବଟିକା] [ନିୟମିତ=ସବୁଦିନ] ଖାଆନ୍ତୁ।",
  pa: "[ਉੱਚ ਰਕਤਚਾਪ=ਹਾਈ ਬੀਪੀ] ਹੋਵੇ ਤਾਂ [ਔਸ਼ਧੀ=ਦਵਾਈ] [ਨਿਯਮਿਤ=ਰੋਜ਼] ਲਓ।",
};
/** The sentence for the animation. A hard word is marked the way the mirror marks a borrowed one, so that both are drawn alike. */
export const hero = (language: Language): (Word & { to?: string })[] => [...HERO[language].normalize("NFC").matchAll(/\[(.+?)=(.+?)\](\S*)|\S+/g)].map((m): Word & { to?: string } =>
  m[1] ? { text: m[1] + m[3], kind: "loan", from: "en", to: m[2] + m[3] } : { text: m[0], kind: "native" });
