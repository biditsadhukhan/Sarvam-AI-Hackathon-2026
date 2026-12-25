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

/** Messages the way offices write them, to try the page with: one on high blood pressure, and one on a waiting period. Claude wrote these; Hindi and Bengali only. */
const HEALTH: Partial<Record<Language, string>> = {
  hi: "उच्च रक्तचाप के रोगियों को नियमित रूप से औषधि का सेवन करना चाहिए और नमक कम खाना चाहिए। पुनः जाँच हेतु अगले माह आएं।",
  bn: "উচ্চ রক্তচাপের রোগীদের নিয়মিত ঔষধ সেবন করা এবং লবণ কম খাওয়া প্রয়োজন। পুনরায় পরীক্ষার জন্য আগামী মাসে আসুন।",
};
const INSURANCE: Partial<Record<Language, string>> = {
  hi: "इस policy में pre-existing disease के लिए 2 साल का waiting period है। Sum insured 5 लाख रुपये है और premium हर साल 1 अप्रैल तक देना है।",
  bn: "এই policy-তে pre-existing disease এর জন্য 2 বছরের waiting period আছে। Sum insured 5 লাখ টাকা, আর premium প্রতি বছর 1 এপ্রিলের মধ্যে দিতে হবে।",
};
export const example = (language: Language, listener: Listener) => (listener === "customer" ? INSURANCE : HEALTH)[language];
