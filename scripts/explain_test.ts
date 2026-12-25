/**
 * Checks "Will they understand?" on sentences whose hard words are known. Typed, so it tests the reading and not the hearing.
 *
 *   npm run explain-test     (needs SARVAM_API_KEY; about 60 short calls, under a minute)
 *
 * Claude wrote the sentences and decided what is hard; no health worker or native speaker has checked them.
 */
import { explain } from "@/lib/explain/ask";
import { once, type Listener } from "@/lib/explain/find";
import { topic } from "@/lib/explain/topics";
import type { Language } from "@/lib/game/languages";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
/** Language, listener, sentence, the words that must be marked, and with a topic, which of its points are said. */
const SAID: [Language, Listener, string, string[], [string, string]?][] = [
  ["hi", "patient", "उच्च रक्तचाप के रोगियों को नियमित रूप से औषधि का सेवन करना चाहिए।", ["उच्च रक्तचाप", "औषधि", "सेवन"]],
  ["hi", "patient", "अगर बच्चे को loose motion हो तो ORS पिलाइए और doctor को दिखाइए।", ["loose motion"]],
  ["hi", "patient", "गर्भ निरोधक के उपयोग से आप अनचाहे गर्भ से बच सकती हैं।", ["गर्भ निरोधक"]],
  ["hi", "patient", "आपका बीपी बढ़ा हुआ है। दवा रोज़ खाइए, ठीक लगे तब भी। नमक कम खाइए और अगले हफ़्ते फिर नाप करवाने आइए।", [], ["bp", "YYY"]],
  ["hi", "patient", "आपका बीपी बढ़ा हुआ है। नमक कम खाइए।", [], ["bp", "NYN"]],
  ["hi", "patient", "बीपी की दवा रोज़ खाइए और नमक कम खाइए।", [], ["bp", "NYN"]],
  ["hi", "patient", "Amlodipine 5 mg रोज़ सुबह एक गोली लीजिए।", []],
  ["hi", "patient", "आपकी biopsy की report में malignancy के संकेत हैं, इसलिए oncologist से परामर्श करें।", ["biopsy", "malignancy", "oncologist", "परामर्श"]],
  ["hi", "grandmother", "दादी, मेरी meeting late हो गई, इसलिए traffic में फँस गया।", ["meeting", "traffic"]],
  ["hi", "news", "आज government ने hospital में नए scheme का उद्घाटन किया और उच्च रक्तचाप की निःशुल्क जाँच आरंभ हुई।", ["government", "hospital", "scheme"]],
  ["hi", "customer", "इस policy में pre-existing disease के लिए 2 साल का waiting period है। Sum insured 5 लाख रुपये है और premium हर साल 1 अप्रैल तक देना है।", ["pre-existing disease", "waiting period", "Sum insured", "premium"], ["waiting", "YYN"]],
  ["hi", "customer", "Premium यानी वह पैसा, जो बीमा चालू रखने के लिए आप हर साल भरते हैं। आपका premium 6000 रुपये है, और 1 अप्रैल तक भरना है। पैसा नहीं भरा तो बीमा बंद हो सकता है।", [], ["paying", "YYN"]],
  ["hi", "customer", "Premium 6000 रुपये है। Nominee का नाम लिखवा दीजिए।", ["Premium", "Nominee"]],
  ["bn", "customer", "Waiting period মানে শুরুর সেই সময়, যখন কিছু অসুখের টাকা পাওয়া যায় না। আপনার বেলায় সেটা 2 বছর। Claim করতে হলে ফোন করবেন।", ["Claim"], ["waiting", "YYN"]],
  ["bn", "patient", "উচ্চ রক্তচাপের রোগীদের নিয়মিত ঔষধ সেবন করা প্রয়োজন।", ["উচ্চ রক্তচাপের", "ঔষধ", "সেবন"]],
  ["bn", "patient", "বাচ্চার loose motion হলে dehydration হতে পারে, তাই বারবার ORS খাওয়ান।", ["loose motion", "dehydration"]],
  ["bn", "patient", "বাচ্চার পাতলা পায়খানা হলে প্রতিবার ORS খাওয়ান, আর খাবার বন্ধ করবেন না। রক্ত দেখলে বা বাচ্চা খুব ঝিমিয়ে পড়লে হাসপাতালে নিয়ে যান।", [], ["ors", "YYY"]],
  ["ta", "patient", "உங்களுக்கு hypertension இருக்கிறது, உப்பு குறைவாக சாப்பிடுங்கள்.", ["hypertension"]],
  ["te", "patient", "మీకు hypertension ఉంది, ఉప్పు తక్కువ తినండి.", ["hypertension"]],
  ["mr", "patient", "तुम्हाला hypertension आहे, मीठ कमी खा आणि रोज गोळी घ्या.", ["hypertension"]],
];

async function main() {
  const left = [...SAID];
  let missed = 0, wanted = 0, extra = 0, points = 0, asked = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let s; (s = left.shift());) {
      const [language, listener, text, want, about] = s, out = await explain(text, language, listener, topic(about?.[0], listener));
      const hard = once(out.hard), miss = want.filter((w) => !hard.some((h) => h.said.includes(w) || w.includes(h.said))), over = hard.filter((h) => !want.some((w) => h.said.includes(w) || w.includes(h.said)));
      wanted += want.length; missed += miss.length; extra += over.length;
      const got = out.points?.map((p) => (p ? "Y" : "N")).join("") ?? "-";
      if (about) { asked++; if (got === about[1]) points++; }
      console.log(`${miss.length || over.length || (about && got !== about[1]) ? "??" : "ok"} ${language} ${listener}: ${text}\n     ${hard.map((h) => `${h.said} → ${h.easy?.text ?? "-"} (${h.by})`).join("; ") || "nothing marked"}${miss.length ? ` | missed: ${miss.join(", ")}` : ""}${over.length ? ` | not expected: ${over.map((h) => h.said).join(", ")}` : ""}${about ? ` | points ${got}, should be ${about[1]}` : ""}`);
    }
  }));
  console.log(`\n${wanted - missed} of ${wanted} hard words marked, ${extra} marked that were not expected, points right in ${points} of ${asked}.`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
