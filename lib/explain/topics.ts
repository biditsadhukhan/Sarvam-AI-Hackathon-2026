import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import type { Listener } from "./find";
import { hero } from "./hero";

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
/** The same for anyone at home. The helpline is India's own for money lost to a fraud. */
export const HOME_TOPICS = [
  { id: "scam", title: "A fake call from the bank", points: ["Nobody from the bank ever asks for a PIN or an OTP", "If someone asks, hang up", "If money is gone, call 1930 at once"] },
  { id: "paying", title: "Paying with the phone", points: ["The PIN is only for paying, never for getting money", "Look at the name before you pay", "Tell nobody your PIN"] },
  { id: "ai", title: "What AI is", points: ["A computer program that learned from many examples", "It can be wrong and still sound sure", "Ask a person about anything important"] },
] as const satisfies readonly Topic[];
export type Topic = { id: string; title: Text; points: readonly Text[] };
export const topicsFor = (listener: Listener): readonly Topic[] => (listener === "customer" ? INSURANCE_TOPICS : listener === "grandmother" ? HOME_TOPICS : TOPICS);
export const topic = (id: unknown, listener: Listener): Topic | undefined => topicsFor(listener).find((x) => x.id === id);

/** The course: every topic is a lesson, learned when the listener can say all of it back. Radio listeners cannot answer, so there is none for them. */
export type Lesson = { listener: Exclude<Listener, "news">; topic: Topic };
export const LESSONS: readonly Lesson[] = (["patient", "customer", "grandmother"] as const).flatMap((listener) => topicsFor(listener).map((topic) => ({ listener, topic })));
export const lessonAt = (listener: Listener, id: string) => LESSONS.findIndex((l) => l.listener === listener && l.topic.id === id);

/**
 * A message the way offices write it, and the same said simply, to go through the whole path without a microphone or a keyboard: one on high blood
 * pressure, one on a fake call from the bank, and one on a waiting period. Each is about the first lesson for that listener. What is not a lesson has its example in hero.ts. Claude wrote these and no native speaker has checked them.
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
const INSURANCE: Record<Language, Example> = {
  hi: { formal: "इस policy में pre-existing disease के लिए 2 साल का waiting period है। Sum insured 5 लाख रुपये है और premium हर साल 1 अप्रैल तक देना है।",
    simple: "जो बीमारी आपको पहले से है, यानी pre-existing disease, वह हमें अभी बता दीजिए। इस policy में 2 साल का waiting period है, यानी उस बीमारी के इलाज का पैसा पहले 2 साल नहीं मिलेगा। Sum insured 5 लाख रुपये है, यानी कंपनी साल में इससे ज़्यादा पैसा नहीं देगी। Premium हर साल 1 अप्रैल तक देना है, यानी बीमा चालू रखने का पैसा।" },
  bn: { formal: "এই policy-তে pre-existing disease এর জন্য 2 বছরের waiting period আছে। Sum insured 5 লাখ টাকা, আর premium প্রতি বছর 1 এপ্রিলের মধ্যে দিতে হবে।",
    simple: "যে অসুখ আপনার আগে থেকেই আছে, মানে pre-existing disease, সেটা আমাদের এখনই জানান। এই policy-তে 2 বছরের waiting period আছে, মানে সেই অসুখের চিকিৎসার টাকা প্রথম 2 বছর পাবেন না। Sum insured 5 লাখ টাকা, মানে কোম্পানি বছরে এর বেশি টাকা দেবে না। Premium প্রতি বছর 1 এপ্রিলের মধ্যে দিতে হবে, মানে বিমা চালু রাখার টাকা।" },
  mr: { formal: "या policy मध्ये pre-existing disease साठी 2 वर्षांचा waiting period आहे. Sum insured 5 लाख रुपये आहे आणि premium दरवर्षी 1 एप्रिलपर्यंत भरायचा आहे.",
    simple: "तुम्हाला आधीपासून असलेला आजार, म्हणजे pre-existing disease, आम्हाला आत्ताच सांगा. या policy मध्ये 2 वर्षांचा waiting period आहे, म्हणजे त्या आजाराच्या उपचाराचे पैसे पहिली 2 वर्षं मिळणार नाहीत. Sum insured 5 लाख रुपये आहे, म्हणजे कंपनी वर्षाला यापेक्षा जास्त पैसे देणार नाही. Premium दरवर्षी 1 एप्रिलपर्यंत भरायचा आहे, म्हणजे विमा चालू ठेवायचे पैसे." },
  te: { formal: "ఈ policy లో pre-existing disease కు 2 సంవత్సరాల waiting period ఉంది. Sum insured 5 లక్షల రూపాయలు, premium ప్రతి సంవత్సరం ఏప్రిల్ 1 లోపు చెల్లించాలి.",
    simple: "మీకు ఇప్పటికే ఉన్న జబ్బు, అంటే pre-existing disease, దాని గురించి మాకు ఇప్పుడే చెప్పండి. ఈ policy లో 2 సంవత్సరాల waiting period ఉంది, అంటే ఆ జబ్బు వైద్యానికి మొదటి 2 సంవత్సరాలు డబ్బు రాదు. Sum insured 5 లక్షల రూపాయలు, అంటే కంపెనీ సంవత్సరానికి అంతకంటే ఎక్కువ ఇవ్వదు. Premium ప్రతి సంవత్సరం ఏప్రిల్ 1 లోపు కట్టాలి, అంటే బీమా ఆగకుండా ఉండటానికి కట్టే డబ్బు." },
  ta: { formal: "இந்த policy-ல் pre-existing disease-க்கு 2 வருட waiting period உள்ளது. Sum insured 5 லட்சம் ரூபாய், premium ஒவ்வொரு வருடமும் ஏப்ரல் 1-க்குள் செலுத்த வேண்டும்.",
    simple: "உங்களுக்கு ஏற்கனவே இருக்கும் நோய், அதாவது pre-existing disease, அதை இப்போதே எங்களிடம் சொல்லுங்கள். இந்த policy-ல் 2 வருட waiting period உள்ளது, அதாவது அந்த நோயின் சிகிச்சைக்கு முதல் 2 வருடம் பணம் கிடைக்காது. Sum insured 5 லட்சம் ரூபாய், அதாவது கம்பெனி ஒரு வருடத்தில் இதற்கு மேல் பணம் தராது. Premium ஒவ்வொரு வருடமும் ஏப்ரல் 1-க்குள் கட்ட வேண்டும், அதாவது இன்ஷூரன்ஸ் நிற்காமல் இருக்கக் கட்டும் பணம்." },
  gu: { formal: "આ policy માં pre-existing disease માટે 2 વર્ષનો waiting period છે. Sum insured 5 લાખ રૂપિયા છે અને premium દર વર્ષે 1 એપ્રિલ સુધીમાં ભરવાનું છે.",
    simple: "જે બીમારી તમને પહેલેથી છે, એટલે કે pre-existing disease, તે અમને અત્યારે જ જણાવો. આ policy માં 2 વર્ષનો waiting period છે, એટલે કે તે બીમારીની સારવારના પૈસા પહેલાં 2 વર્ષ નહીં મળે. Sum insured 5 લાખ રૂપિયા છે, એટલે કે કંપની વર્ષમાં આનાથી વધારે પૈસા નહીં આપે. Premium દર વર્ષે 1 એપ્રિલ સુધીમાં ભરવાનું છે, એટલે કે વીમો ચાલુ રાખવાના પૈસા." },
  kn: { formal: "ಈ policy ಯಲ್ಲಿ pre-existing disease ಗೆ 2 ವರ್ಷಗಳ waiting period ಇದೆ. Sum insured 5 ಲಕ್ಷ ರೂಪಾಯಿ, premium ಪ್ರತಿ ವರ್ಷ ಏಪ್ರಿಲ್ 1 ರೊಳಗೆ ಪಾವತಿಸಬೇಕು.",
    simple: "ನಿಮಗೆ ಈಗಾಗಲೇ ಇರುವ ಕಾಯಿಲೆ, ಅಂದರೆ pre-existing disease, ಅದನ್ನು ನಮಗೆ ಈಗಲೇ ಹೇಳಿ. ಈ policy ಯಲ್ಲಿ 2 ವರ್ಷಗಳ waiting period ಇದೆ, ಅಂದರೆ ಆ ಕಾಯಿಲೆಯ ಚಿಕಿತ್ಸೆಗೆ ಮೊದಲ 2 ವರ್ಷ ಹಣ ಸಿಗುವುದಿಲ್ಲ. Sum insured 5 ಲಕ್ಷ ರೂಪಾಯಿ, ಅಂದರೆ ಕಂಪನಿ ಒಂದು ವರ್ಷದಲ್ಲಿ ಇದಕ್ಕಿಂತ ಹೆಚ್ಚು ಹಣ ಕೊಡುವುದಿಲ್ಲ. Premium ಪ್ರತಿ ವರ್ಷ ಏಪ್ರಿಲ್ 1 ರೊಳಗೆ ಕಟ್ಟಬೇಕು, ಅಂದರೆ ವಿಮೆ ನಿಲ್ಲದಂತೆ ಇರಲು ಕಟ್ಟುವ ಹಣ." },
  ml: { formal: "ഈ policy-യിൽ pre-existing disease-ന് 2 വർഷത്തെ waiting period ഉണ്ട്. Sum insured 5 ലക്ഷം രൂപയാണ്, premium എല്ലാ വർഷവും ഏപ്രിൽ 1-നകം അടയ്ക്കണം.",
    simple: "നിങ്ങൾക്ക് ഇപ്പോൾത്തന്നെയുള്ള അസുഖം, അതായത് pre-existing disease, അത് ഞങ്ങളോട് ഇപ്പോൾ പറയണം. ഈ policy-യിൽ 2 വർഷത്തെ waiting period ഉണ്ട്, അതായത് ആ അസുഖത്തിന്റെ ചികിത്സയ്ക്ക് ആദ്യത്തെ 2 വർഷം പണം കിട്ടില്ല. Sum insured 5 ലക്ഷം രൂപയാണ്, അതായത് കമ്പനി ഒരു വർഷം അതിൽ കൂടുതൽ പണം തരില്ല. Premium എല്ലാ വർഷവും ഏപ്രിൽ 1-നകം അടയ്ക്കണം, അതായത് ഇൻഷുറൻസ് നിന്നുപോകാതിരിക്കാൻ അടയ്ക്കുന്ന പണം." },
  od: { formal: "ଏହି policy ରେ pre-existing disease ପାଇଁ 2 ବର୍ଷର waiting period ଅଛି। Sum insured 5 ଲକ୍ଷ ଟଙ୍କା ଏବଂ premium ପ୍ରତି ବର୍ଷ 1 ଏପ୍ରିଲ ସୁଦ୍ଧା ଦେବାକୁ ହେବ।",
    simple: "ଆପଣଙ୍କର ଆଗରୁ ଯେଉଁ ରୋଗ ଅଛି, ମାନେ pre-existing disease, ତାହା ଆମକୁ ଏବେ ହିଁ କୁହନ୍ତୁ। ଏହି policy ରେ 2 ବର୍ଷର waiting period ଅଛି, ମାନେ ସେହି ରୋଗର ଚିକିତ୍ସା ପାଇଁ ପ୍ରଥମ 2 ବର୍ଷ ଟଙ୍କା ମିଳିବ ନାହିଁ। Sum insured 5 ଲକ୍ଷ ଟଙ୍କା, ମାନେ କମ୍ପାନୀ ବର୍ଷକୁ ଏହାଠାରୁ ଅଧିକ ଟଙ୍କା ଦେବ ନାହିଁ। Premium ପ୍ରତି ବର୍ଷ 1 ଏପ୍ରିଲ ସୁଦ୍ଧା ଦେବାକୁ ହେବ, ମାନେ ବୀମା ଚାଲୁ ରଖିବାର ଟଙ୍କା।" },
  pa: { formal: "ਇਸ policy ਵਿੱਚ pre-existing disease ਲਈ 2 ਸਾਲ ਦਾ waiting period ਹੈ। Sum insured 5 ਲੱਖ ਰੁਪਏ ਹੈ ਅਤੇ premium ਹਰ ਸਾਲ 1 ਅਪ੍ਰੈਲ ਤੱਕ ਦੇਣਾ ਹੈ।",
    simple: "ਜਿਹੜੀ ਬਿਮਾਰੀ ਤੁਹਾਨੂੰ ਪਹਿਲਾਂ ਤੋਂ ਹੈ, ਯਾਨੀ pre-existing disease, ਉਹ ਸਾਨੂੰ ਹੁਣੇ ਦੱਸ ਦਿਓ। ਇਸ policy ਵਿੱਚ 2 ਸਾਲ ਦਾ waiting period ਹੈ, ਯਾਨੀ ਉਸ ਬਿਮਾਰੀ ਦੇ ਇਲਾਜ ਦੇ ਪੈਸੇ ਪਹਿਲੇ 2 ਸਾਲ ਨਹੀਂ ਮਿਲਣਗੇ। Sum insured 5 ਲੱਖ ਰੁਪਏ ਹੈ, ਯਾਨੀ ਕੰਪਨੀ ਸਾਲ ਵਿੱਚ ਇਸ ਤੋਂ ਵੱਧ ਪੈਸੇ ਨਹੀਂ ਦੇਵੇਗੀ। Premium ਹਰ ਸਾਲ 1 ਅਪ੍ਰੈਲ ਤੱਕ ਦੇਣਾ ਹੈ, ਯਾਨੀ ਬੀਮਾ ਚਾਲੂ ਰੱਖਣ ਦੇ ਪੈਸੇ।" },
};
/** These leave out what to do when such a call comes, so that there is something for her to ask. */
const HOME: Record<Language, Example> = {
  hi: { formal: "बैंक के प्रतिनिधि कदापि आपका पिन अथवा ओटीपी नहीं माँगते। धनराशि की हानि होने पर तत्काल 1930 पर सूचित करें।",
    simple: "बैंक से कोई भी फ़ोन करके पिन या ओटीपी नहीं माँगता। कोई माँगे, तो फ़ोन काट दीजिए। पैसे चले जाएँ, तो उसी वक़्त 1930 पर फ़ोन कीजिए।" },
  bn: { formal: "ব্যাংকের প্রতিনিধি কদাপি আপনার পিন অথবা ওটিপি জানতে চান না। অর্থের ক্ষতি হলে তৎক্ষণাৎ 1930 নম্বরে অবহিত করুন।",
    simple: "ব্যাংকের কেউ ফোন করে পিন বা ওটিপি চায় না। কেউ চাইলে ফোন কেটে দেবেন। টাকা চলে গেলে সঙ্গে সঙ্গে 1930 নম্বরে ফোন করবেন।" },
  mr: { formal: "बँकेचे प्रतिनिधी कदापि आपला पिन अथवा ओटीपी विचारत नाहीत. आर्थिक नुकसान झाल्यास तत्काळ 1930 वर सूचित करावे.",
    simple: "बँकेतलं कोणीही फोन करून पिन किंवा ओटीपी मागत नाही. कोणी मागितला तर फोन ठेवून द्या. पैसे गेले तर लगेच 1930 ला फोन करा." },
  te: { formal: "బ్యాంకు ప్రతినిధులు ఎన్నడూ మీ పిన్ లేదా ఓటీపీని అభ్యర్థించరు. ధన నష్టం సంభవించినచో తక్షణమే 1930 కు తెలియజేయగలరు.",
    simple: "బ్యాంకు వాళ్ళు ఎవరూ ఫోన్ చేసి పిన్, ఓటీపీ అడగరు. ఎవరైనా అడిగితే ఫోన్ పెట్టేయండి. డబ్బు పోతే వెంటనే 1930 కి ఫోన్ చేయండి." },
  ta: { formal: "வங்கிப் பிரதிநிதிகள் ஒருபோதும் உங்கள் பின் அல்லது ஓடிபியைக் கோருவதில்லை. நிதி இழப்பு ஏற்பட்டால் உடனடியாக 1930 எண்ணில் புகார் பதிவு செய்யவும்.",
    simple: "பேங்க்ல இருந்து யாரும் போன் பண்ணி பின், ஓடிபி கேட்க மாட்டாங்க. யாராவது கேட்டா போனை வச்சிடுங்க. பணம் போயிட்டா உடனே 1930க்கு போன் பண்ணுங்க." },
  gu: { formal: "બેંકના પ્રતિનિધિઓ કદાપિ આપનો પિન અથવા ઓટીપી માંગતા નથી. નાણાકીય નુકસાન થાય તો તત્કાળ 1930 પર સૂચિત કરવું.",
    simple: "બેંકમાંથી કોઈ ફોન કરીને પિન કે ઓટીપી માંગતું નથી. કોઈ માંગે તો ફોન કાપી નાખો. પૈસા જતા રહે તો તરત 1930 પર ફોન કરો." },
  kn: { formal: "ಬ್ಯಾಂಕ್ ಪ್ರತಿನಿಧಿಗಳು ಎಂದಿಗೂ ನಿಮ್ಮ ಪಿನ್ ಅಥವಾ ಒಟಿಪಿಯನ್ನು ವಿಚಾರಿಸುವುದಿಲ್ಲ. ಆರ್ಥಿಕ ನಷ್ಟ ಸಂಭವಿಸಿದಲ್ಲಿ ತಕ್ಷಣ 1930 ಗೆ ದೂರು ದಾಖಲಿಸಿ.",
    simple: "ಬ್ಯಾಂಕಿನಿಂದ ಯಾರೂ ಫೋನ್ ಮಾಡಿ ಪಿನ್, ಒಟಿಪಿ ಕೇಳಲ್ಲ. ಯಾರಾದರೂ ಕೇಳಿದರೆ ಫೋನ್ ಇಟ್ಟುಬಿಡಿ. ದುಡ್ಡು ಹೋದರೆ ತಕ್ಷಣ 1930 ಗೆ ಫೋನ್ ಮಾಡಿ." },
  ml: { formal: "ബാങ്ക് പ്രതിനിധികൾ ഒരിക്കലും താങ്കളുടെ പിൻ അഥവാ ഒടിപി ആവശ്യപ്പെടുകയില്ല. ധനനഷ്ടം സംഭവിച്ചാൽ തൽക്ഷണം 1930-ൽ വിവരം അറിയിക്കുക.",
    simple: "ബാങ്കിൽ നിന്ന് ആരും ഫോൺ വിളിച്ച് പിന്നോ ഒടിപിയോ ചോദിക്കില്ല. ആരെങ്കിലും ചോദിച്ചാൽ ഫോൺ കട്ട് ചെയ്യണം. പൈസ പോയാൽ ഉടനെ 1930-ൽ വിളിക്കണം." },
  od: { formal: "ବ୍ୟାଙ୍କ ପ୍ରତିନିଧି କଦାପି ଆପଣଙ୍କ ପିନ୍ ଅଥବା ଓଟିପି ମାଗନ୍ତି ନାହିଁ। ଆର୍ଥିକ କ୍ଷତି ଘଟିଲେ ତତ୍କ୍ଷଣାତ୍ 1930ରେ ଅବଗତ କରାନ୍ତୁ।",
    simple: "ବ୍ୟାଙ୍କରୁ କେହି ଫୋନ କରି ପିନ୍ କି ଓଟିପି ମାଗନ୍ତି ନାହିଁ। କେହି ମାଗିଲେ ଫୋନ କାଟି ଦିଅନ୍ତୁ। ଟଙ୍କା ଚାଲିଗଲେ ସଙ୍ଗେ ସଙ୍ଗେ 1930କୁ ଫୋନ କରନ୍ତୁ।" },
  pa: { formal: "ਬੈਂਕ ਦੇ ਪ੍ਰਤੀਨਿਧ ਕਦਾਚਿਤ ਤੁਹਾਡਾ ਪਿੰਨ ਜਾਂ ਓਟੀਪੀ ਨਹੀਂ ਮੰਗਦੇ। ਵਿੱਤੀ ਨੁਕਸਾਨ ਹੋਣ ਉਪਰੰਤ ਤਤਕਾਲ 1930 'ਤੇ ਸੂਚਿਤ ਕਰੋ।",
    simple: "ਬੈਂਕ ਤੋਂ ਕੋਈ ਵੀ ਫ਼ੋਨ ਕਰਕੇ ਪਿੰਨ ਜਾਂ ਓਟੀਪੀ ਨਹੀਂ ਮੰਗਦਾ। ਕੋਈ ਮੰਗੇ ਤਾਂ ਫ਼ੋਨ ਕੱਟ ਦਿਓ। ਪੈਸੇ ਚਲੇ ਜਾਣ ਤਾਂ ਉਸੇ ਵੇਲੇ 1930 'ਤੇ ਫ਼ੋਨ ਕਰੋ।" },
};
/** The example to go through: in the first lesson for that listener one about its topic, and for something of your own the sentence that page shows. */
export function example(language: Language, listener: Listener, own = listener === "news"): Example {
  if (!own) return (listener === "customer" ? INSURANCE : listener === "grandmother" ? HOME : HEALTH)[language];
  const words = hero(language, listener);
  return { formal: words.map((w) => w.text).join(" "), simple: words.map((w) => w.to ?? w.text).join(" ") };
}

/** What nearly everyone says when they are asked whether they understood, on the first page and then in the words of whoever is asked. All of it comes down to "Yes, yes, all right." */
const NOD: Record<Language, Record<"start" | "patient" | "customer" | "grandmother", string>> = {
  hi: { start: "हाँ हाँ, ठीक है।", patient: "जी, समझ में आ गया।", customer: "अच्छा अच्छा, चलो ठीक है।", grandmother: "हाँ बेटा, समझ गई।" },
  bn: { start: "হ্যাঁ হ্যাঁ, ঠিক আছে।", patient: "আচ্ছা, বুঝেছি।", customer: "ও আচ্ছা, বেশ বেশ।", grandmother: "হ্যাঁ বাবা, বুঝলাম।" },
  mr: { start: "हो हो, ठीक आहे.", patient: "बरं, समजलं.", customer: "अच्छा, चालेल चालेल.", grandmother: "हो बाळा, कळलं." },
  te: { start: "సరే సరే, అర్థమైంది.", patient: "అలాగేనండి, తెలిసింది.", customer: "ఓహో, బాగుంది, సరే.", grandmother: "సరే నాన్నా, అర్థమైంది." },
  ta: { start: "சரி சரி, புரிஞ்சுது.", patient: "ம், சரிங்க.", customer: "ஓ அப்படியா, சரி.", grandmother: "சரிப்பா, புரிஞ்சுது." },
  gu: { start: "હા હા, સમજાઈ ગયું.", patient: "સારું, ખબર પડી ગઈ.", customer: "અચ્છા, ચાલો ઠીક છે.", grandmother: "હા બેટા, સમજી ગઈ." },
  kn: { start: "ಸರಿ ಸರಿ, ಅರ್ಥ ಆಯ್ತು.", patient: "ಆಯ್ತು, ಗೊತ್ತಾಯ್ತು.", customer: "ಓ ಹೌದಾ, ಸರಿ ಬಿಡಿ.", grandmother: "ಹೂಂ ಮಗಾ, ತಿಳೀತು." },
  ml: { start: "ശരി ശരി, മനസ്സിലായി.", patient: "ആ, അങ്ങനെ ചെയ്യാം.", customer: "ഓ, അതു ശരി.", grandmother: "ആ മക്കളേ, മനസ്സിലായി." },
  od: { start: "ହଁ ହଁ, ବୁଝିଗଲି।", patient: "ଆଜ୍ଞା, ଠିକ୍ ଅଛି।", customer: "ଓହୋ, ହଉ ହଉ।", grandmother: "ହଁ ବାପା, ବୁଝିଲି।" },
  pa: { start: "ਹਾਂ ਹਾਂ, ਠੀਕ ਹੈ।", patient: "ਜੀ, ਸਮਝ ਆ ਗਈ।", customer: "ਅੱਛਾ ਅੱਛਾ, ਚੰਗਾ ਜੀ।", grandmother: "ਹਾਂ ਪੁੱਤ, ਸਮਝ ਗਈ।" },
};
export const nod = (language: Language, who: string = "start") => (NOD[language] as Record<string, string>)[who] ?? NOD[language].start;
/** What to ask then. It puts the blame for anything unclear on whoever explained: "I want to be sure I explained it well. What did you understand?" */
export const SAY_BACK: Record<Language, string> = {
  hi: "मैंने ठीक से समझाया या नहीं, यह जानना है। आपने क्या समझा?", bn: "আমি ঠিকমতো বোঝাতে পারলাম কি না, দেখতে চাই। আপনি কী বুঝলেন, একটু বলুন তো?",
  mr: "मी नीट समजावलं का, ते बघायचं आहे. तुम्हाला काय समजलं?", te: "నేను సరిగ్గా చెప్పానో లేదో చూసుకోవాలి. మీకు ఏం అర్థమైంది?",
  ta: "நான் சரியா சொன்னேனான்னு பாக்கணும். உங்களுக்கு என்ன புரிஞ்சுது?", gu: "મેં બરાબર સમજાવ્યું કે નહીં, તે જોવું છે. તમને શું સમજાયું?",
  kn: "ನಾನು ಸರಿಯಾಗಿ ಹೇಳಿದೆನಾ ಅಂತ ನೋಡಬೇಕು. ನಿಮಗೆ ಏನು ಅರ್ಥ ಆಯ್ತು?", ml: "ഞാൻ ശരിക്ക് പറഞ്ഞുതന്നോ എന്ന് നോക്കണം. നിങ്ങൾക്ക് എന്താണ് മനസ്സിലായത്?",
  od: "ମୁଁ ଠିକ୍ ଭାବେ ବୁଝାଇଲି କି ନାହିଁ, ଜାଣିବାକୁ ଚାହେଁ। ଆପଣ କଣ ବୁଝିଲେ?", pa: "ਮੈਂ ਠੀਕ ਤਰ੍ਹਾਂ ਸਮਝਾਇਆ ਜਾਂ ਨਹੀਂ, ਇਹ ਜਾਣਨਾ ਹੈ। ਤੁਹਾਨੂੰ ਕੀ ਸਮਝ ਆਇਆ?" };
