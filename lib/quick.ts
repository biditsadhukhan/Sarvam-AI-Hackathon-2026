import { hero, marked } from "@/lib/explain/hero";
import type { Listener } from "@/lib/explain/find";
import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";

/**
 * The quick test at the top of the first page: she says yes, and you guess whether she understood. One of the three did, so that neither answer is always
 * right. `said` marks a hard word as in lib/explain/hero.ts: [hard=everyday]. Without it, the first page's own sentence is said.
 * Claude wrote these and no native speaker has checked them.
 */
type Round = { who: Exclude<Listener, "news">; nod: "start" | Listener; hue: string; got: boolean; said?: Record<Language, string>; english: Text; thought: Record<Language, string>; thinks: Text };
export const ROUNDS: readonly Round[] = [
  { who: "patient", nod: "start", hue: "teal", got: false, english: "In case of high blood pressure, take the medication regularly.", thinks: "High blood pressure? Is my blood running low?", thought: {
    hi: "उच्च रक्तचाप? मेरा खून कम हो गया है क्या?", bn: "উচ্চ রক্তচাপ? আমার রক্ত কমে গেছে নাকি?", mr: "उच्च रक्तदाब? माझं रक्त कमी झालंय का?", te: "అధిక రక్తపోటా? నా రక్తం తగ్గిందా ఏమిటి?", ta: "உயர் இரத்த அழுத்தமா? எனக்கு ரத்தம் குறைஞ்சுடுச்சா?",
    gu: "ઉચ્ચ રક્તચાપ? મારું લોહી ઓછું થઈ ગયું કે શું?", kn: "ಅಧಿಕ ರಕ್ತದೊತ್ತಡನಾ? ನನ್ನ ರಕ್ತ ಕಡಿಮೆ ಆಗಿದೆಯಾ?", ml: "ഉയർന്ന രക്തസമ്മർദ്ദമോ? എന്റെ രക്തം കുറഞ്ഞുപോയോ?", od: "ଉଚ୍ଚ ରକ୍ତଚାପ? ମୋ ରକ୍ତ କମିଗଲା କି?", pa: "ਉੱਚ ਰਕਤਚਾਪ? ਮੇਰਾ ਖ਼ੂਨ ਘਟ ਗਿਆ ਹੈ ਕੀ?" } },
  { who: "grandmother", nod: "grandmother", hue: "pink", got: true, english: "Grandma, if anyone asks for your PIN on the phone, hang up.", thinks: "Whoever asks for my PIN, I hang up. Even if he says he is from the bank.", said: {
    hi: "दादी, फ़ोन पर कोई पिन पूछे, तो फ़ोन काट देना।", bn: "ঠাকুমা, ফোনে কেউ পিন চাইলে ফোনটা কেটে দিও।", mr: "आजी, फोनवर कोणी पिन विचारला, तर फोन ठेवून दे.", te: "నానమ్మా, ఫోన్‌లో ఎవరైనా పిన్ అడిగితే ఫోన్ పెట్టేయ్.", ta: "பாட்டி, போன்ல யாராவது பின் கேட்டா, போனை வச்சிடுங்க.",
    gu: "દાદી, ફોન પર કોઈ પિન માંગે, તો ફોન કાપી નાખજો.", kn: "ಅಜ್ಜಿ, ಫೋನಲ್ಲಿ ಯಾರಾದ್ರೂ ಪಿನ್ ಕೇಳಿದ್ರೆ ಫೋನ್ ಇಟ್ಟುಬಿಡಿ.", ml: "മുത്തശ്ശീ, ഫോണിൽ ആരെങ്കിലും പിൻ ചോദിച്ചാൽ ഫോൺ വെച്ചേക്കണം.", od: "ଜେଜେମା, ଫୋନରେ କେହି ପିନ୍ ମାଗିଲେ ଫୋନ କାଟିଦେବ।", pa: "ਦਾਦੀ ਜੀ, ਫ਼ੋਨ 'ਤੇ ਕੋਈ ਪਿੰਨ ਪੁੱਛੇ, ਤਾਂ ਫ਼ੋਨ ਕੱਟ ਦਿਓ।" }, thought: {
    hi: "कोई भी पिन पूछे, मैं फ़ोन रख दूँगी। बैंक वाला बोले, तब भी।", bn: "যে-ই পিন চাক, আমি ফোন কেটে দেব। ব্যাঙ্কের লোক বললেও।", mr: "कोणीही पिन विचारला, तरी मी फोन ठेवणार. बँकेतून बोलतोय म्हणाला, तरी.", te: "ఎవరు పిన్ అడిగినా ఫోన్ పెట్టేస్తా. బ్యాంకు వాళ్ళమని చెప్పినా సరే.", ta: "யார் பின் கேட்டாலும் போனை வச்சிடுவேன். பேங்க்ல இருந்துன்னு சொன்னாலும்.",
    gu: "કોઈ પણ પિન માંગે, હું ફોન કાપી નાખીશ. બેંકમાંથી બોલું છું એમ કહે તોય.", kn: "ಯಾರು ಪಿನ್ ಕೇಳಿದ್ರೂ ಫೋನ್ ಇಡ್ತೀನಿ. ಬ್ಯಾಂಕಿಂದ ಅಂದ್ರೂ ಅಷ್ಟೇ.", ml: "ആര് പിൻ ചോദിച്ചാലും ഞാൻ ഫോൺ വെക്കും. ബാങ്കിൽ നിന്നാണെന്ന് പറഞ്ഞാലും.", od: "ଯିଏ ପିନ୍ ମାଗୁ, ମୁଁ ଫୋନ କାଟିଦେବି। ବ୍ୟାଙ୍କରୁ କହୁଛି କହିଲେ ବି।", pa: "ਕੋਈ ਵੀ ਪਿੰਨ ਪੁੱਛੇ, ਮੈਂ ਫ਼ੋਨ ਕੱਟ ਦਿਆਂਗੀ। ਬੈਂਕ ਵਾਲਾ ਕਹੇ, ਤਾਂ ਵੀ।" } },
  { who: "customer", nod: "customer", hue: "blue", got: false, english: "During the waiting period, no claim is admissible.", thinks: "Waiting? So I have to sit in a queue at the office?", said: {
    hi: "[प्रतीक्षा अवधि=शुरू के महीनों] में [दावा=पैसा] [मान्य नहीं होगा=नहीं मिलेगा]।", bn: "[প্রতীক্ষাকালে=প্রথম কয়েক মাসে] [দাবি=টাকা] [গ্রাহ্য হবে না=পাবেন না]।", mr: "[प्रतीक्षा कालावधीत=सुरुवातीच्या महिन्यांत] [दावा=पैसे] [ग्राह्य धरला जाणार नाही=मिळणार नाहीत].",
    te: "[నిరీక్షణ కాలంలో=మొదటి నెలల్లో] [క్లెయిమ్=డబ్బు] [అనుమతించబడదు=రాదు].", ta: "[காத்திருப்புக் காலத்தில்=முதல் சில மாதங்களில்] [கோரிக்கை=பணம்] [ஏற்கப்படாது=கிடைக்காது].", gu: "[પ્રતીક્ષા સમયગાળામાં=શરૂના મહિનાઓમાં] [દાવો=પૈસા] [માન્ય ગણાશે નહીં=નહીં મળે].",
    kn: "[ನಿರೀಕ್ಷಣಾ ಅವಧಿಯಲ್ಲಿ=ಮೊದಲ ತಿಂಗಳುಗಳಲ್ಲಿ] [ಕ್ಲೇಮ್=ದುಡ್ಡು] [ಮಾನ್ಯವಾಗುವುದಿಲ್ಲ=ಸಿಗಲ್ಲ].", ml: "[കാത്തിരിപ്പ് കാലയളവിൽ=ആദ്യ മാസങ്ങളിൽ] [ക്ലെയിം=പണം] [അനുവദനീയമല്ല=കിട്ടില്ല].", od: "[ପ୍ରତୀକ୍ଷା ଅବଧିରେ=ପ୍ରଥମ କିଛି ମାସରେ] [ଦାବି=ଟଙ୍କା] [ଗ୍ରାହ୍ୟ ହେବ ନାହିଁ=ମିଳିବ ନାହିଁ]।", pa: "[ਉਡੀਕ ਮਿਆਦ=ਪਹਿਲੇ ਮਹੀਨਿਆਂ] ਦੌਰਾਨ [ਦਾਅਵਾ=ਪੈਸਾ] [ਮੰਨਣਯੋਗ ਨਹੀਂ ਹੋਵੇਗਾ=ਨਹੀਂ ਮਿਲੇਗਾ]।" }, thought: {
    hi: "प्रतीक्षा? मतलब दफ़्तर में लाइन में बैठना पड़ेगा?", bn: "প্রতীক্ষা? মানে অফিসে গিয়ে বসে থাকতে হবে?", mr: "प्रतीक्षा? म्हणजे ऑफिसमध्ये रांगेत बसावं लागेल?", te: "నిరీక్షణా? అంటే ఆఫీసులో లైన్లో కూర్చోవాలా?", ta: "காத்திருப்பா? அப்போ ஆபீஸ்ல வரிசையில உட்காரணுமா?",
    gu: "પ્રતીક્ષા? એટલે ઑફિસમાં લાઇનમાં બેસવું પડશે?", kn: "ನಿರೀಕ್ಷಣೆನಾ? ಅಂದ್ರೆ ಆಫೀಸಲ್ಲಿ ಸಾಲಲ್ಲಿ ಕೂರಬೇಕಾ?", ml: "കാത്തിരിപ്പോ? അപ്പോ ഓഫീസിൽ വരി നിൽക്കണോ?", od: "ପ୍ରତୀକ୍ଷା? ମାନେ ଅଫିସରେ ଲାଇନରେ ବସିବାକୁ ପଡ଼ିବ?", pa: "ਉਡੀਕ? ਮਤਲਬ ਦਫ਼ਤਰ ਵਿੱਚ ਲਾਈਨ ਵਿੱਚ ਬੈਠਣਾ ਪਵੇਗਾ?" } },
];
/** What is said to her, word by word. The hard ones have a `to`. */
export const saidTo = (language: Language, round: Round) => (round.said ? marked(round.said[language]) : hero(language, "start"));
