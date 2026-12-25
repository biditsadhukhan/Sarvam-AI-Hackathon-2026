import type { Language } from "@/lib/game/languages";
import type { Origin } from "./loans";
import type { Word } from "./read";

type Speech = {
  /** Words from Persian, Arabic, Portuguese or Sanskrit, and words from English in this script. They show the models where the line is. */
  old: string; english: string;
  /** Endings Saaras writes apart after a word in Latin script: "office এ". Hindi and Punjabi have words of their own there instead. */
  ends: string;
  /** Shown before anyone has spoken. [office=কার্যালয়=karjaloy] is an English word and what it turns into; an older loan has its origin after an @. */
  example: string;
};
export const SPEECH: Record<Language, Speech> = {
  bn: { old: "জানালা, চাবি, কলম, দরকার, খুব", english: "টেবিল, স্কুলে, ডাক্তারকে, হাসপাতালে, বাসটা",
    ends: "এ এর র য় তে কে টা টার টাকে টাতে টি টির টিকে টায় রা দের গুলো গুলোর গুলোকে গুলোতে গুলি খানা",
    example: "আজ [office-এ=কার্যালয়=karjaloy] অনেক কাজ ছিল, তাই বাড়ি ফিরতে [late=বিলম্ব=bilombo] হল। পথে [খুব=অত্যন্ত=ottyonto@fa] [traffic=যানজট=janjot] ছিল।" },
  hi: { old: "किताब, चाबी, दुकान, ज़रूरत, कुर्सी", english: "टेबल, स्कूल, डॉक्टर, बस, मोबाइल", ends: "",
    example: "आज [office=कार्यालय=karyalay] में बहुत काम था, इसलिए घर लौटने में [late=विलंब=vilamb] हो गया। [रास्ते=मार्ग=maarg@fa] में बहुत [traffic=यातायात=yatayat] था।" },
  mr: { old: "चावी, खुर्ची, दुकान, कागद, जरूर", english: "टेबल, स्कूलमध्ये, डॉक्टरला, बसने, मोबाईलवर", ends: "ला ने नी चा ची चे च्या त वर मध्ये तून वरून साठी",
    example: "आज [office-मध्ये=कार्यालय=karyalay] खूप काम होतं, म्हणून घरी यायला [late=उशीर=ushir] झाला. [रस्त्यावर=मार्ग=maarg@fa] खूप [traffic=वाहतूक=vahatuk] होती." },
  te: { old: "కుర్చీ, కిటికీ, దుకాణం, కాగితం, కలం", english: "టేబుల్, స్కూల్‌లో, డాక్టర్‌కి, బస్సు, ఫోన్‌ని", ends: "లో లోని లోకి కి కు ని ను తో లు ల పై",
    example: "ఈ [రోజు=దినం=dinam@fa] [office-లో=కార్యాలయం=karyalayam] చాలా పని ఉంది, అందుకే ఇంటికి రావడం [late=ఆలస్యం=aalasyam] అయింది. దారిలో చాలా [traffic=రాకపోకలు=raakapokalu] ఉంది." },
  ta: { old: "சாவி, ஜன்னல், நாற்காலி, வக்கீல், கடுதாசி", english: "டேபிள், ஸ்கூலுக்கு, டாக்டரை, பஸ்ஸில், போன்", ends: "ல் ல இல் இல க்கு உக்கு கு ஐ யை இன் ஓட உடன் கள்",
    example: "இன்று [office-ல்=அலுவலகம்=aluvalagam] நிறைய வேலை இருந்தது, அதனால் வீடு திரும்ப [late=தாமதம்=thaamadham] ஆனது. சாலையில் அதிக [traffic=நெரிசல்=nerisal] இருந்தது." },
  gu: { old: "ચાવી, ખુરશી, દુકાન, કાગળ, જરૂર", english: "ટેબલ, સ્કૂલમાં, ડૉક્ટરને, બસમાં, મોબાઇલ", ends: "માં ને નો ની નું ના થી પર ઓ",
    example: "આજે [office-માં=કાર્યાલય=karyalay] ઘણું કામ હતું, એટલે ઘરે આવતાં [late=મોડું=modu] થયું. [રસ્તામાં=માર્ગ=maarg@fa] બહુ [traffic=અવરજવર=avarjavar] હતી." },
  kn: { old: "ಕುರ್ಚಿ, ಕಿಟಕಿ, ಕಾಗದ, ದರ್ಜಿ, ಜರೂರು", english: "ಟೇಬಲ್, ಸ್ಕೂಲಿಗೆ, ಡಾಕ್ಟರನ್ನು, ಬಸ್ಸು, ಫೋನ್", ends: "ಗೆ ಇಗೆ ನಲ್ಲಿ ದಲ್ಲಿ ಅಲ್ಲಿ ಯಲ್ಲಿ ಲ್ಲಿ ಇಂದ ನಿಂದ ಅನ್ನು ನ್ನು ಗಳು ಗಳ ದ ನ",
    example: "ಇಂದು [office-ನಲ್ಲಿ=ಕಾರ್ಯಾಲಯ=karyalaya] ತುಂಬಾ ಕೆಲಸ ಇತ್ತು, ಹಾಗಾಗಿ ಮನೆಗೆ ಬರಲು [late=ತಡ=tada] ಆಯಿತು. ದಾರಿಯಲ್ಲಿ ತುಂಬಾ [traffic=ದಟ್ಟಣೆ=dattane] ಇತ್ತು." },
  ml: { old: "കസേര, ജനൽ, ചാവി, കടലാസ്, മേശ", english: "ടേബിൾ, സ്കൂളിൽ, ഡോക്ടറെ, ബസ്സിൽ, ഫോൺ", ends: "ൽ ഇൽ യിൽ ന് ഇന് ന്റെ ഇന്റെ യുടെ നെ ലേക്ക് ഇലേക്ക് കൾ ഉം",
    example: "ഇന്ന് [office-ൽ=കാര്യാലയം=karyalayam] ഒരുപാട് ജോലി ഉണ്ടായിരുന്നു, അതുകൊണ്ട് വീട്ടിൽ എത്താൻ [late=താമസം=thamasam] ആയി. വഴിയിൽ നല്ല [traffic=തിരക്ക്=thirakku] ആയിരുന്നു." },
  od: { old: "ଚାବି, କାଗଜ, କଲମ, ଦରକାର, ଜମି", english: "ଟେବୁଲ, ସ୍କୁଲରେ, ଡାକ୍ତରଙ୍କୁ, ବସରେ, ମୋବାଇଲ", ends: "ରେ ର କୁ ରୁ ଟା ଟି ଟାକୁ ଟିକୁ ଗୁଡ଼ିକ",
    example: "ଆଜି [office-ରେ=କାର୍ଯ୍ୟାଳୟ=karjyalaya] ବହୁତ କାମ ଥିଲା, ସେଥିପାଇଁ ଘରକୁ ଫେରିବାରେ [late=ବିଳମ୍ବ=bilamba] ହେଲା। [ରାସ୍ତାରେ=ପଥ=patha@fa] ବହୁତ [traffic=ଭିଡ଼=bhida] ଥିଲା।" },
  pa: { old: "ਚਾਬੀ, ਕੁਰਸੀ, ਦੁਕਾਨ, ਕਿਤਾਬ, ਜ਼ਰੂਰਤ", english: "ਟੇਬਲ, ਸਕੂਲ, ਡਾਕਟਰ, ਬੱਸ, ਮੋਬਾਈਲ", ends: "",
    example: "ਅੱਜ [office=ਕਾਰਿਆਲਾ=kaarialaa] ਵਿੱਚ ਬਹੁਤ ਕੰਮ ਸੀ, ਇਸ ਲਈ ਘਰ ਮੁੜਨ ਵਿੱਚ [late=ਚਿਰ=chir] ਹੋ ਗਿਆ। ਰਾਹ ਵਿੱਚ ਬਹੁਤ [traffic=ਆਵਾਜਾਈ=aavajaai] ਸੀ।" },
};

export const example = (language: Language): Word[] => SPEECH[language].example.normalize("NFC").split(" ").map((w) => {
  const [, text, to, roman, after] = w.match(/^\[(.+?)=(.+?)=(.+?)\](.*)$/) ?? [];
  const [say, from = "en"] = (roman ?? "").split("@");
  return text ? { text: text + after, kind: "loan", from: from as Origin, swap: { text: to, roman: say, bank: false } } : { text: w, kind: "native" };
});
