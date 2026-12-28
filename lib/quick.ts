import { hero, marked } from "@/lib/explain/hero";
import type { Listener } from "@/lib/explain/find";
import { nod } from "@/lib/explain/topics";
import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";

/**
 * The story at the top of the first page. She says yes; you guess what she will do; then you see her do it. One of the three understood, so that neither answer is
 * always right. For whoever did not, each hard word turns into the everyday one, and then she thinks `then` and does the right thing. `said` marks a hard word as in
 * lib/explain/hero.ts: [hard=everyday]. Without it, the first page's own sentence is said. Claude wrote these and no native speaker has checked them.
 */
export type Hearer = Exclude<Listener, "news">;
type Spoken = Record<Language, string>;
type Round = { who: Hearer; nod: "start" | Listener; /** Her yes in English. */ yes: Text; hue: string; got: boolean; /** Where it is said. */ place: Text; /** What she does when she understood, and what when she did not. */ does: Text; fails: Text; /** The lesson that ends in the same way, and which of its points decides it. */ lesson: { id: string; point: number }; said?: Spoken; english: Text; caller?: Spoken; thought: Spoken; thinks: Text; then?: { thought: Spoken; thinks: Text } };
export const ROUNDS: readonly Round[] = [
  { who: "patient", nod: "start", yes: "Yes, yes, all right.", hue: "teal", got: false, place: "At the clinic", does: "She takes a tablet every day.", fails: "The tablets stay in the box.", lesson: { id: "bp", point: 0 }, english: "In case of high blood pressure, take the medication regularly.", thinks: "High blood pressure? Is my blood running low?", thought: {
    hi: "उच्च रक्तचाप? मेरा खून कम हो गया है क्या?", bn: "উচ্চ রক্তচাপ? আমার রক্ত কমে গেছে নাকি?", mr: "उच्च रक्तदाब? माझं रक्त कमी झालंय का?", te: "అధిక రక్తపోటా? నా రక్తం తగ్గిందా ఏమిటి?", ta: "உயர் இரத்த அழுத்தமா? எனக்கு ரத்தம் குறைஞ்சுடுச்சா?",
    gu: "ઉચ્ચ રક્તચાપ? મારું લોહી ઓછું થઈ ગયું કે શું?", kn: "ಅಧಿಕ ರಕ್ತದೊತ್ತಡನಾ? ನನ್ನ ರಕ್ತ ಕಡಿಮೆ ಆಗಿದೆಯಾ?", ml: "ഉയർന്ന രക്തസമ്മർദ്ദമോ? എന്റെ രക്തം കുറഞ്ഞുപോയോ?", od: "ଉଚ୍ଚ ରକ୍ତଚାପ? ମୋ ରକ୍ତ କମିଗଲା କି?", pa: "ਉੱਚ ਰਕਤਚਾਪ? ਮੇਰਾ ਖ਼ੂਨ ਘਟ ਗਿਆ ਹੈ ਕੀ?" },
    then: { thinks: "Oh, BP! So I take the medicine every day.", thought: {
      hi: "अच्छा, बीपी! तो दवा रोज़ लेनी है।", bn: "ও, প্রেশার! তাহলে ওষুধটা রোজ খেতে হবে।", mr: "अच्छा, बीपी! म्हणजे गोळी रोज घ्यायची.", te: "ఓ, బీపీనా! అంటే మందు రోజూ వేసుకోవాలి.", ta: "ஓ, பிபியா! அப்போ மாத்திரையை தினமும் சாப்பிடணும்.",
      gu: "અચ્છા, બીપી! એટલે દવા રોજ લેવાની.", kn: "ಓ, ಬಿಪಿನಾ! ಅಂದ್ರೆ ಮಾತ್ರೆ ದಿನಾ ತಗೋಬೇಕು.", ml: "ഓ, ബിപി! അപ്പോ മരുന്ന് ദിവസവും കഴിക്കണം.", od: "ଓ, ବିପି! ତେବେ ବଟିକା ସବୁଦିନ ଖାଇବାକୁ ହେବ।", pa: "ਅੱਛਾ, ਬੀਪੀ! ਮਤਲਬ ਦਵਾਈ ਰੋਜ਼ ਲੈਣੀ ਹੈ।" } } },
  { who: "grandmother", nod: "grandmother", yes: "Yes, dear. I understood.", hue: "pink", got: true, place: "With your grandmother", does: "She hangs up.", fails: "She gives her PIN on the phone.", lesson: { id: "scam", point: 1 }, english: "Grandma, if anyone asks for your PIN on the phone, hang up.", caller: {
    hi: "मैं बैंक से बोल रहा हूँ। अपना पिन बताइए।", bn: "আমি ব্যাঙ্ক থেকে বলছি। আপনার পিনটা বলুন।", mr: "मी बँकेतून बोलतोय. तुमचा पिन सांगा.", te: "నేను బ్యాంకు నుంచి మాట్లాడుతున్నాను. మీ పిన్ చెప్పండి.", ta: "நான் பேங்க்ல இருந்து பேசறேன். உங்க பின் சொல்லுங்க.",
    gu: "હું બેંકમાંથી બોલું છું. તમારો પિન કહો.", kn: "ನಾನು ಬ್ಯಾಂಕಿಂದ ಮಾತಾಡ್ತಿದ್ದೀನಿ. ನಿಮ್ಮ ಪಿನ್ ಹೇಳಿ.", ml: "ഞാൻ ബാങ്കിൽ നിന്നാണ് വിളിക്കുന്നത്. നിങ്ങളുടെ പിൻ പറയൂ.", od: "ମୁଁ ବ୍ୟାଙ୍କରୁ କହୁଛି। ଆପଣଙ୍କ ପିନ୍ କୁହନ୍ତୁ।", pa: "ਮੈਂ ਬੈਂਕ ਤੋਂ ਬੋਲ ਰਿਹਾ ਹਾਂ। ਆਪਣਾ ਪਿੰਨ ਦੱਸੋ।" }, thinks: "Whoever asks for my PIN, I hang up. Even if he says he is from the bank.", said: {
    hi: "दादी, फ़ोन पर कोई पिन पूछे, तो फ़ोन काट देना।", bn: "ঠাকুমা, ফোনে কেউ পিন চাইলে ফোনটা কেটে দিও।", mr: "आजी, फोनवर कोणी पिन विचारला, तर फोन ठेवून दे.", te: "నానమ్మా, ఫోన్‌లో ఎవరైనా పిన్ అడిగితే ఫోన్ పెట్టేయ్.", ta: "பாட்டி, போன்ல யாராவது பின் கேட்டா, போனை வச்சிடுங்க.",
    gu: "દાદી, ફોન પર કોઈ પિન માંગે, તો ફોન કાપી નાખજો.", kn: "ಅಜ್ಜಿ, ಫೋನಲ್ಲಿ ಯಾರಾದ್ರೂ ಪಿನ್ ಕೇಳಿದ್ರೆ ಫೋನ್ ಇಟ್ಟುಬಿಡಿ.", ml: "മുത്തശ്ശീ, ഫോണിൽ ആരെങ്കിലും പിൻ ചോദിച്ചാൽ ഫോൺ വെച്ചേക്കണം.", od: "ଜେଜେମା, ଫୋନରେ କେହି ପିନ୍ ମାଗିଲେ ଫୋନ କାଟିଦେବ।", pa: "ਦਾਦੀ ਜੀ, ਫ਼ੋਨ 'ਤੇ ਕੋਈ ਪਿੰਨ ਪੁੱਛੇ, ਤਾਂ ਫ਼ੋਨ ਕੱਟ ਦਿਓ।" }, thought: {
    hi: "कोई भी पिन पूछे, मैं फ़ोन रख दूँगी। बैंक वाला बोले, तब भी।", bn: "যে-ই পিন চাক, আমি ফোন কেটে দেব। ব্যাঙ্কের লোক বললেও।", mr: "कोणीही पिन विचारला, तरी मी फोन ठेवणार. बँकेतून बोलतोय म्हणाला, तरी.", te: "ఎవరు పిన్ అడిగినా ఫోన్ పెట్టేస్తా. బ్యాంకు వాళ్ళమని చెప్పినా సరే.", ta: "யார் பின் கேட்டாலும் போனை வச்சிடுவேன். பேங்க்ல இருந்துன்னு சொன்னாலும்.",
    gu: "કોઈ પણ પિન માંગે, હું ફોન કાપી નાખીશ. બેંકમાંથી બોલું છું એમ કહે તોય.", kn: "ಯಾರು ಪಿನ್ ಕೇಳಿದ್ರೂ ಫೋನ್ ಇಡ್ತೀನಿ. ಬ್ಯಾಂಕಿಂದ ಅಂದ್ರೂ ಅಷ್ಟೇ.", ml: "ആര് പിൻ ചോദിച്ചാലും ഞാൻ ഫോൺ വെക്കും. ബാങ്കിൽ നിന്നാണെന്ന് പറഞ്ഞാലും.", od: "ଯିଏ ପିନ୍ ମାଗୁ, ମୁଁ ଫୋନ କାଟିଦେବି। ବ୍ୟାଙ୍କରୁ କହୁଛି କହିଲେ ବି।", pa: "ਕੋਈ ਵੀ ਪਿੰਨ ਪੁੱਛੇ, ਮੈਂ ਫ਼ੋਨ ਕੱਟ ਦਿਆਂਗੀ। ਬੈਂਕ ਵਾਲਾ ਕਹੇ, ਤਾਂ ਵੀ।" } },
  { who: "customer", nod: "customer", yes: "Oh, I see. All right.", hue: "blue", got: false, place: "Selling insurance", does: "She puts some money aside.", fails: "She goes and waits at the office.", lesson: { id: "waiting", point: 1 }, english: "During the waiting period, no claim is admissible.", thinks: "Waiting? So I have to sit in a queue at the office?", said: {
    hi: "[प्रतीक्षा अवधि=शुरू के महीनों] में [दावा=पैसा] [मान्य नहीं होगा=नहीं मिलेगा]।", bn: "[প্রতীক্ষাকালে=প্রথম কয়েক মাসে] [দাবি=টাকা] [গ্রাহ্য হবে না=পাবেন না]।", mr: "[प्रतीक्षा कालावधीत=सुरुवातीच्या महिन्यांत] [दावा=पैसे] [ग्राह्य धरला जाणार नाही=मिळणार नाहीत].",
    te: "[నిరీక్షణ కాలంలో=మొదటి నెలల్లో] [క్లెయిమ్=డబ్బు] [అనుమతించబడదు=రాదు].", ta: "[காத்திருப்புக் காலத்தில்=முதல் சில மாதங்களில்] [கோரிக்கை=பணம்] [ஏற்கப்படாது=கிடைக்காது].", gu: "[પ્રતીક્ષા સમયગાળામાં=શરૂના મહિનાઓમાં] [દાવો=પૈસા] [માન્ય ગણાશે નહીં=નહીં મળે].",
    kn: "[ನಿರೀಕ್ಷಣಾ ಅವಧಿಯಲ್ಲಿ=ಮೊದಲ ತಿಂಗಳುಗಳಲ್ಲಿ] [ಕ್ಲೇಮ್=ದುಡ್ಡು] [ಮಾನ್ಯವಾಗುವುದಿಲ್ಲ=ಸಿಗಲ್ಲ].", ml: "[കാത്തിരിപ്പ് കാലയളവിൽ=ആദ്യ മാസങ്ങളിൽ] [ക്ലെയിം=പണം] [അനുവദനീയമല്ല=കിട്ടില്ല].", od: "[ପ୍ରତୀକ୍ଷା ଅବଧିରେ=ପ୍ରଥମ କିଛି ମାସରେ] [ଦାବି=ଟଙ୍କା] [ଗ୍ରାହ୍ୟ ହେବ ନାହିଁ=ମିଳିବ ନାହିଁ]।", pa: "[ਉਡੀਕ ਮਿਆਦ=ਪਹਿਲੇ ਮਹੀਨਿਆਂ] ਦੌਰਾਨ [ਦਾਅਵਾ=ਪੈਸਾ] [ਮੰਨਣਯੋਗ ਨਹੀਂ ਹੋਵੇਗਾ=ਨਹੀਂ ਮਿਲੇਗਾ]।" }, thought: {
    hi: "प्रतीक्षा? मतलब दफ़्तर में लाइन में बैठना पड़ेगा?", bn: "প্রতীক্ষা? মানে অফিসে গিয়ে বসে থাকতে হবে?", mr: "प्रतीक्षा? म्हणजे ऑफिसमध्ये रांगेत बसावं लागेल?", te: "నిరీక్షణా? అంటే ఆఫీసులో లైన్లో కూర్చోవాలా?", ta: "காத்திருப்பா? அப்போ ஆபீஸ்ல வரிசையில உட்காரணுமா?",
    gu: "પ્રતીક્ષા? એટલે ઑફિસમાં લાઇનમાં બેસવું પડશે?", kn: "ನಿರೀಕ್ಷಣೆನಾ? ಅಂದ್ರೆ ಆಫೀಸಲ್ಲಿ ಸಾಲಲ್ಲಿ ಕೂರಬೇಕಾ?", ml: "കാത്തിരിപ്പോ? അപ്പോ ഓഫീസിൽ വരി നിൽക്കണോ?", od: "ପ୍ରତୀକ୍ଷା? ମାନେ ଅଫିସରେ ଲାଇନରେ ବସିବାକୁ ପଡ଼ିବ?", pa: "ਉਡੀਕ? ਮਤਲਬ ਦਫ਼ਤਰ ਵਿੱਚ ਲਾਈਨ ਵਿੱਚ ਬੈਠਣਾ ਪਵੇਗਾ?" },
    then: { thinks: "Oh! So in the first months I get no money.", thought: {
      hi: "अच्छा! यानी शुरू के महीनों में पैसा नहीं मिलेगा।", bn: "ও! মানে প্রথম কয়েক মাস টাকা পাব না।", mr: "अच्छा! म्हणजे सुरुवातीचे काही महिने पैसे मिळणार नाहीत.", te: "ఓహో! అంటే మొదటి నెలల్లో డబ్బు రాదు.", ta: "ஓ! அப்போ முதல் சில மாசம் பணம் கிடைக்காது.",
      gu: "અચ્છા! એટલે શરૂના મહિનાઓમાં પૈસા નહીં મળે.", kn: "ಓ! ಅಂದ್ರೆ ಮೊದಲ ತಿಂಗಳುಗಳಲ್ಲಿ ದುಡ್ಡು ಸಿಗಲ್ಲ.", ml: "ഓ! അപ്പോ ആദ്യ മാസങ്ങളിൽ പണം കിട്ടില്ല.", od: "ଓ! ମାନେ ପ୍ରଥମ କିଛି ମାସ ଟଙ୍କା ମିଳିବ ନାହିଁ।", pa: "ਅੱਛਾ! ਮਤਲਬ ਪਹਿਲੇ ਮਹੀਨਿਆਂ ਵਿੱਚ ਪੈਸਾ ਨਹੀਂ ਮਿਲੇਗਾ।" } } },
];
/** What is said to her, word by word. The hard ones have a `to`. */
export const saidTo = (language: Language, round: Round) => (round.said ? marked(round.said[language]) : hero(language, "start"));

/** One thing that is heard and stands under the picture. */
export type Line = { id: "yes" | "caller" | "thought" | "then"; by: Text; text: string; english: Text };
/** What is heard at each point: the yes when it is told, then what she thinks (after the caller, if there is one), and once the words are easy what she thinks then. */
export function linesOf(language: Language, round: Round, at: "told" | "guessed" | "clear"): Line[] {
  if (at === "told") return [{ id: "yes", by: "She says", text: nod(language, round.nod), english: round.yes }];
  if (at === "clear" && round.then) return [{ id: "then", by: "She thinks", text: round.then.thought[language], english: round.then.thinks }];
  return [...(round.caller ? [{ id: "caller", by: "The caller", text: round.caller[language], english: "I am calling from the bank. Tell me your PIN." } as const] : []),
    { id: "thought", by: "She thinks", text: round.thought[language], english: round.thinks }];
}
/** Recorded once by `npm run stories`, so that it plays at once and needs no call. */
export const clipOf = (language: Language, who: Hearer, id: Line["id"]) => `/quick/${language}-${who}-${id}.mp3`;
const VOICES: Record<Hearer | "caller", string> = { patient: "suman_hi_companion", grandmother: "roopa_hi_narration", customer: "shalini_hi_companion", caller: "ashok_hi_character" };
/** Every line with who acts it and how, for the recordings. */
export const spoken = (language: Language) => ROUNDS.flatMap((r) => (["told", "guessed", "clear"] as const).flatMap((at) => (at === "clear" && !r.then ? [] : linesOf(language, r, at))).map(({ id, text }) => ({
  file: clipOf(language, r.who, id), speaker: VOICES[id === "caller" ? id : r.who], part: { text, ...(id === "caller" ? {} : { feel: id === "thought" && !r.got ? "confused" as const : "happy" as const }) } })));
