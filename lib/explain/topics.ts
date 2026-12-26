import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import type { Listener } from "./find";

/** Things a health worker explains, and what the listener has to take away. Fewer hard words only count as better if these are still said. */
export const TOPICS = [
  { id: "bp", title: "High blood pressure", points: ["Take the medicine every day, even when you feel well", "Eat less salt", "Come back to have it measured"] },
  { id: "ors", title: "A child with diarrhoea", points: ["Give ORS after every loose stool", "Keep feeding the child", "Go to the health centre if there is blood, or the child is very sleepy"] },
  { id: "pregnancy", title: "Care in pregnancy", points: ["Take the iron tablet every day", "Come for all the check-ups", "Go to hospital at once if there is bleeding"] },
  { id: "spacing", title: "Time between two children", points: ["There are safe ways to wait before the next child", "The choice is yours", "Ask the health worker which way suits you"] },
] as const satisfies readonly Topic[];
/** The same for insurance agents. No amounts or periods are given here: those differ from one policy to the next. */
export const INSURANCE_TOPICS = [
  { id: "waiting", title: "The waiting period", points: ["Some illnesses are not covered at the start", "How long the wait is", "Tell the company about any illness you already have"] },
  { id: "exclusions", title: "What is not covered", points: ["The policy does not pay for everything", "An example of something it does not pay for", "Read the full list before signing"] },
  { id: "paying", title: "Paying on time", points: ["How much to pay, and when", "The policy can stop if you do not pay", "Who gets the money if you die"] },
] as const satisfies readonly Topic[];
export type Topic = { id: string; title: Text; points: readonly Text[] };
export const topicsFor = (listener: Listener): readonly Topic[] => (listener === "customer" ? INSURANCE_TOPICS : TOPICS);
export const topic = (id: unknown, listener: Listener): Topic | undefined => topicsFor(listener).find((x) => x.id === id);

/**
 * A message the way offices write it, and the same said simply, to go through the whole path without a microphone or a keyboard: one on high blood
 * pressure, and one on a waiting period (Hindi and Bengali only). Claude wrote these and no native speaker has checked them.
 */
export type Example = { formal: string; simple: string };
const HEALTH: Record<Language, Example> = {
  hi: { formal: "उच्च रक्तचाप के रोगियों को नियमित रूप से औषधि का सेवन करना चाहिए और नमक कम खाना चाहिए। पुनः जाँच हेतु अगले माह आएं।",
    simple: "आपको हाई बीपी है। दवा रोज़ लीजिए, तबीयत ठीक लगे तब भी। नमक कम खाइए। अगले महीने फिर से बीपी नपवाने आइए।" },
  bn: { formal: "উচ্চ রক্তচাপের রোগীদের নিয়মিত ঔষধ সেবন করা এবং লবণ কম খাওয়া প্রয়োজন। পুনরায় পরীক্ষার জন্য আগামী মাসে আসুন।",
    simple: "আপনার হাই প্রেশার আছে। শরীর ভালো লাগলেও ওষুধ রোজ খাবেন। নুন কম খাবেন। সামনের মাসে আবার প্রেশার মাপাতে আসবেন।" },
  mr: { formal: "उच्च रक्तदाबाच्या रुग्णांनी नियमितपणे औषधाचे सेवन करावे आणि आहारातील मिठाचे प्रमाण कमी करावे. पुनर्तपासणीसाठी पुढील महिन्यात यावे.",
    simple: "तुम्हाला हाय बीपी आहे. बरं वाटलं तरी गोळी रोज घ्या. मीठ कमी खा. पुढच्या महिन्यात परत बीपी तपासायला या." },
  te: { formal: "అధిక రక్తపోటు ఉన్న రోగులు క్రమం తప్పకుండా ఔషధాన్ని సేవించాలి, ఉప్పు తక్కువగా తీసుకోవాలి. పునఃపరీక్ష కొరకు వచ్చే మాసంలో రావాలి.",
    simple: "మీకు బీపీ ఎక్కువగా ఉంది. బాగానే ఉన్నా రోజూ మందు వేసుకోండి. ఉప్పు తక్కువ తినండి. వచ్చే నెల మళ్ళీ బీపీ చూపించుకోవడానికి రండి." },
  ta: { formal: "உயர் இரத்த அழுத்தம் உள்ள நோயாளிகள் மருந்தைத் தவறாமல் உட்கொள்ள வேண்டும், உப்பைக் குறைக்க வேண்டும். மறுபரிசோதனைக்கு அடுத்த மாதம் வருகை தரவும்.",
    simple: "உங்களுக்கு பிபி அதிகமாக இருக்கிறது. நன்றாக இருந்தாலும் தினமும் மாத்திரை சாப்பிடுங்கள். உப்பு குறைவாகச் சாப்பிடுங்கள். அடுத்த மாதம் மறுபடியும் பிபி பார்க்க வாருங்கள்." },
  gu: { formal: "ઉચ્ચ રક્તચાપના દર્દીઓએ નિયમિતપણે ઔષધનું સેવન કરવું અને મીઠું ઓછું લેવું. પુનઃ તપાસ અર્થે આગામી માસમાં આવવું.",
    simple: "તમને હાઈ બીપી છે. સારું લાગે તો પણ દવા રોજ લો. મીઠું ઓછું ખાઓ. આવતા મહિને ફરી બીપી ચેક કરાવવા આવો." },
  kn: { formal: "ಅಧಿಕ ರಕ್ತದೊತ್ತಡದ ರೋಗಿಗಳು ನಿಯಮಿತವಾಗಿ ಔಷಧಿಯನ್ನು ಸೇವಿಸಬೇಕು ಮತ್ತು ಉಪ್ಪನ್ನು ಕಡಿಮೆ ಮಾಡಬೇಕು. ಮರುಪರೀಕ್ಷೆಗಾಗಿ ಮುಂದಿನ ಮಾಸದಲ್ಲಿ ಆಗಮಿಸಬೇಕು.",
    simple: "ನಿಮಗೆ ಬಿಪಿ ಜಾಸ್ತಿ ಇದೆ. ಚೆನ್ನಾಗಿದ್ದರೂ ದಿನಾ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಿ. ಉಪ್ಪು ಕಡಿಮೆ ತಿನ್ನಿ. ಮುಂದಿನ ತಿಂಗಳು ಮತ್ತೆ ಬಿಪಿ ನೋಡಿಸಲು ಬನ್ನಿ." },
  ml: { formal: "ഉയർന്ന രക്തസമ്മർദ്ദമുള്ള രോഗികൾ മുടങ്ങാതെ ഔഷധം സേവിക്കുകയും ഉപ്പിന്റെ ഉപയോഗം നിയന്ത്രിക്കുകയും വേണം. പുനഃപരിശോധനയ്ക്കായി അടുത്ത മാസം ഹാജരാകുക.",
    simple: "നിങ്ങൾക്ക് ബിപി കൂടുതലാണ്. സുഖം തോന്നിയാലും ദിവസവും മരുന്ന് കഴിക്കണം. ഉപ്പ് കുറച്ച് കഴിക്കുക. അടുത്ത മാസം വീണ്ടും ബിപി നോക്കാൻ വരണം." },
  od: { formal: "ଉଚ୍ଚ ରକ୍ତଚାପ ରୋଗୀମାନେ ନିୟମିତ ଔଷଧ ସେବନ କରିବା ଏବଂ ଲବଣ କମ୍ ଖାଇବା ଆବଶ୍ୟକ। ପୁନଃ ପରୀକ୍ଷା ନିମନ୍ତେ ଆଗାମୀ ମାସରେ ଆସନ୍ତୁ।",
    simple: "ଆପଣଙ୍କର ହାଇ ବିପି ଅଛି। ଭଲ ଲାଗିଲେ ବି ସବୁଦିନ ଔଷଧ ଖାଆନ୍ତୁ। ଲୁଣ କମ୍ ଖାଆନ୍ତୁ। ଆସନ୍ତା ମାସରେ ଆଉ ଥରେ ବିପି ମାପିବାକୁ ଆସନ୍ତୁ।" },
  pa: { formal: "ਉੱਚ ਰਕਤਚਾਪ ਦੇ ਮਰੀਜ਼ਾਂ ਨੂੰ ਨਿਯਮਿਤ ਰੂਪ ਵਿੱਚ ਔਸ਼ਧੀ ਦਾ ਸੇਵਨ ਕਰਨਾ ਚਾਹੀਦਾ ਹੈ ਅਤੇ ਲੂਣ ਘੱਟ ਖਾਣਾ ਚਾਹੀਦਾ ਹੈ। ਪੁਨਰ ਜਾਂਚ ਲਈ ਅਗਲੇ ਮਹੀਨੇ ਆਓ।",
    simple: "ਤੁਹਾਨੂੰ ਹਾਈ ਬੀਪੀ ਹੈ। ਠੀਕ ਲੱਗੇ ਤਾਂ ਵੀ ਦਵਾਈ ਰੋਜ਼ ਲਓ। ਲੂਣ ਘੱਟ ਖਾਓ। ਅਗਲੇ ਮਹੀਨੇ ਫਿਰ ਬੀਪੀ ਚੈੱਕ ਕਰਵਾਉਣ ਆਓ।" },
};
const INSURANCE: Partial<Record<Language, Example>> = {
  hi: { formal: "इस policy में pre-existing disease के लिए 2 साल का waiting period है। Sum insured 5 लाख रुपये है और premium हर साल 1 अप्रैल तक देना है।",
    simple: "जो बीमारी आपको पहले से है, यानी pre-existing disease, वह हमें अभी बता दीजिए। इस policy में 2 साल का waiting period है, यानी उस बीमारी के इलाज का पैसा पहले 2 साल नहीं मिलेगा। Sum insured 5 लाख रुपये है, यानी कंपनी साल में इससे ज़्यादा पैसा नहीं देगी। Premium हर साल 1 अप्रैल तक देना है, यानी बीमा चालू रखने का पैसा।" },
  bn: { formal: "এই policy-তে pre-existing disease এর জন্য 2 বছরের waiting period আছে। Sum insured 5 লাখ টাকা, আর premium প্রতি বছর 1 এপ্রিলের মধ্যে দিতে হবে।",
    simple: "যে অসুখ আপনার আগে থেকেই আছে, মানে pre-existing disease, সেটা আমাদের এখনই জানান। এই policy-তে 2 বছরের waiting period আছে, মানে সেই অসুখের চিকিৎসার টাকা প্রথম 2 বছর পাবেন না। Sum insured 5 লাখ টাকা, মানে কোম্পানি বছরে এর বেশি টাকা দেবে না। Premium প্রতি বছর 1 এপ্রিলের মধ্যে দিতে হবে, মানে বিমা চালু রাখার টাকা।" },
};
export const example = (language: Language, listener: Listener): Example | undefined => (listener === "customer" ? INSURANCE : HEALTH)[language];
