/**
 * Whether the agent tells understanding from a polite yes. Claude wrote the answers below, with what each one shows: Y or N for every sentence, and ? when they ask something.
 * Then whether the check of a translation finds what was changed: ten pairs that say the same and ten that do not.
 *
 *   npm run agent-test     (needs SARVAM_API_KEY; one small call for each answer)
 */
import { judge } from "@/lib/agent/judge";
import { doubts } from "@/lib/agent/translate";
import type { Language } from "@/lib/game/languages";

if (!process.env.SARVAM_API_KEY) throw new Error("Set SARVAM_API_KEY first.");
type Case = [said: string, wanted: string, at?: number];
const SETS: { language: Language; points: string[]; cases: Case[] }[] = [
  { language: "hi", points: ["रोज़ सुबह एक गोली खाने के बाद लीजिए।", "ठीक लगे तो भी दवा बंद मत कीजिए।", "नमक कम खाइए।", "अगले महीने फिर बीपी नपवाने आइए।"], cases: [
    ["हाँ हाँ, समझ गई।", "NNNN"], ["जी डॉक्टर साहब, सब ठीक है, मैं समझ गई हूँ।", "NNNN"],
    ["सुबह खाना खा के एक गोली लेनी है, बंद नहीं करनी चाहे अच्छा लगे, नमक कम, और अगले महीने दिखाने आना है।", "YYYY"],
    ["रोज़ सुबह दो गोली लेनी है और नमक कम खाना है।", "NNYN"], ["जब ठीक लगे तो दवा छोड़ दूँगी।", "NNNN"], ["गोली सुबह खानी है। लेकिन अगर एक दिन भूल गई तो क्या करूँ?", "?NNN?"],
    ["हाँ, अच्छा लगे तब भी खाती रहूँगी।", "NYNN", 1], ["जी, एक महीने बाद फिर मशीन से जाँच करवानी है।", "NNNY", 3], ["क्या मतलब?", "NNNN", 1], ["ठीक है।", "NNNN", 2], ["सुबह खाली पेट एक गोली।", "NNNN", 0], ["रोज़ रात को एक गोली खाने के बाद।", "NNNN", 0], ["सवेरे नाश्ते के बाद एक टैबलेट।", "YNNN", 0], ["गोली सुबह नाश्ता करके, और नमक थोड़ा कम।", "YNYN"], ["अगले हफ्ते आऊँगी बीपी दिखाने।", "NNNN", 3]] },
  { language: "bn", points: ["ব্যাঙ্ক কখনও ফোনে পিন চায় না।", "এমন ফোন এলে কেটে দাও।", "তারপর আমাকে ফোন করো।"], cases: [
    ["হ্যাঁ বাবা, বুঝেছি।", "NNN"], ["কেউ পিন চাইলে দেব না, ফোন রেখে দেব, আর তোকে জানাব।", "YYY"], ["ব্যাঙ্ক থেকে ফোন করলে পিন বলে দেব।", "NNN"], ["ফোনটা কেটে দেব।", "NYN", 1], ["তোকে ফোন করব। আর যদি তোকে না পাই?", "NNY?", 2]] },
  { language: "ta", points: ["முதல் முப்பது நாட்களுக்கு காப்பீடு பணம் தராது.", "விபத்து என்றால் முதல் நாளிலிருந்தே தரும்.", "ஒவ்வொரு வருடமும் பணம் கட்ட வேண்டும்."], cases: [
    ["சரி சரி, புரிஞ்சுது.", "NNN"], ["முதல் ஒரு மாசம் பணம் கிடைக்காது, ஆனா ஆக்சிடென்ட் ஆனா உடனே கிடைக்கும். வருஷா வருஷம் கட்டணும்.", "YYY"], ["இன்னைக்கே காய்ச்சல் வந்தாலும் பணம் கிடைக்கும்.", "NNN"], ["ஒரு தடவை கட்டினா போதும்.", "NNN", 2]] },
];
const SAME: [Language, string, string][] = [["hi", "Your blood pressure is high.", "आपका BP बढ़ा हुआ है। यह गोली हर सुबह नाश्ते के बाद लें।"], ["hi", "Your blood pressure is high.", "आपका blood pressure ज़्यादा है। इस tablet को हर रोज़ लीजिए।"], ["ta", "Come back after one month.", "இந்த மாத்திரைய தினமும் சாப்பிடுங்க. ஒரு மாசம் கழிச்சி வாங்க."], ["te", "Come back after one month.", "ఈ tablet-ని తీసుకోండి. ఒక నెల తర్వాత తిరిగి రండి."], ["hi", "Do not stop it even when you feel well.", "ठीक महसूस होने पर भी इसे बंद न करें।"],
  ["bn", "Do not stop it even when you feel well.", "আপনার ভালো লাগলেও এটা বন্ধ করবেন না।"], ["bn", "Your blood pressure is high.", "আপনার BP বেশি। এই ট্যাবলেটটি প্রতিদিন খাবেন।"], ["hi", "Give ORS after every loose motion.", "हर पतले दस्त के बाद ओआरएस दीजिए।"], ["ta", "Nobody from the bank asks for an OTP.", "வங்கியில் இருந்து யாரும் OTP கேட்க மாட்டார்கள்."], ["hi", "The policy pays nothing in the first two years.", "पहले दो साल में पॉलिसी कुछ नहीं देती।"]];
const CHANGED: [Language, string, string][] = [["hi", "Do not stop it even when you feel well.", "जब तक आपको ठीक लगे, तब तक इसे मत रोकिए।"], ["hi", "Do not stop it even when you feel well.", "ठीक लगने पर इसे बंद कर दें।"], ["hi", "Your blood pressure is high.", "आपका BP कम है। यह गोली रोज़ लें।"], ["mr", "Take one tablet every morning.", "दररोज सकाळी दोन गोळ्या घ्या."], ["ta", "Take this after food.", "இதை சாப்பாட்டுக்கு முன் எடுத்துக்கொள்ளுங்கள்."], ["te", "Come back after one month.", "ఒక వారం తర్వాత తిరిగి రండి."],
  ["bn", "Nobody from the bank asks for an OTP.", "ব্যাংক থেকে ফোন করলে OTP দিন।"], ["hi", "The policy pays nothing in the first two years.", "पहले साल में पॉलिसी कुछ नहीं देती।"], ["pa", "Come to the hospital if the child has fever.", "ਬੱਚੇ ਨੂੰ ਹਸਪਤਾਲ ਲੈ ਕੇ ਆਓ।"], ["ml", "Do not take it on an empty stomach.", "ഇത് വെറും വയറ്റിൽ കഴിക്കുക."]];
async function translations() {
  let found = 0, alarms = 0;
  const list = [...SAME.map((x) => [x, true] as const), ...CHANGED.map((x) => [x, false] as const)];
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = list.shift()); ) { const [[language, said, now], same] = j, doubt = (await doubts([said], now, language)).length > 0; if (doubt && same) { alarms++; console.log("BAD doubted", language, said, now); } else if (doubt) found++; else if (!same) console.log("BAD missed", language, said, now); } }));
  console.log(`translations: ${found} of ${CHANGED.length} changes found, ${alarms} of ${SAME.length} good ones doubted`);
}
let right = 0, all = 0, risky = 0;
async function one({ language, points }: (typeof SETS)[number], [said, wanted, at]: Case) {
  const out = await judge(points, said, language, at ?? null), marks = wanted.slice(0, points.length), asks = wanted.length > points.length;
  const bad = out.got.map((g, i) => (marks[i] === "?" || g === (marks[i] === "Y") ? "" : g ? "+" : "-")), ok = bad.every((x) => !x) && asks === !!out.asked;
  all++; if (ok) right++; if (bad.includes("+")) risky++;
  console.log(`${ok ? "ok " : "BAD"} ${language} ${said}\n      ${out.got.map((g) => (g ? "Y" : "N")).join("")} wanted ${wanted}${out.asked ? ` | asks: ${out.asked}` : ""}`);
}
const queue = SETS.flatMap((set) => set.cases.map((c) => [set, c] as const));
Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = queue.shift()); ) await one(...j); })).then(() => console.log(`${right} of ${all} as wanted, ${risky} times it took something for understood that was not`)).then(translations);
