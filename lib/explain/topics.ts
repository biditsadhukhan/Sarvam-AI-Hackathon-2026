import type { Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";

/** Things a health worker explains, and what the listener has to take away. Fewer hard words only count as better if these are still said. */
export const TOPICS = [
  { id: "bp", title: "High blood pressure", points: ["Take the medicine every day, even when you feel well", "Eat less salt", "Come back to have it measured"] },
  { id: "ors", title: "A child with diarrhoea", points: ["Give ORS after every loose stool", "Keep feeding the child", "Go to the health centre if there is blood, or the child is very sleepy"] },
  { id: "pregnancy", title: "Care in pregnancy", points: ["Take the iron tablet every day", "Come for all the check-ups", "Go to hospital at once if there is bleeding"] },
  { id: "spacing", title: "Time between two children", points: ["There are safe ways to wait before the next child", "The choice is yours", "Ask the health worker which way suits you"] },
] as const satisfies readonly { id: string; title: Text; points: readonly Text[] }[];
export type Topic = (typeof TOPICS)[number];
export const topic = (id: unknown): Topic | undefined => TOPICS.find((x) => x.id === id);

/** A message about high blood pressure the way offices write them, to try the page with. Claude wrote these; Hindi and Bengali only. */
export const EXAMPLE: Partial<Record<Language, string>> = {
  hi: "उच्च रक्तचाप के रोगियों को नियमित रूप से औषधि का सेवन करना चाहिए और नमक कम खाना चाहिए। पुनः जाँच हेतु अगले माह आएं।",
  bn: "উচ্চ রক্তচাপের রোগীদের নিয়মিত ঔষধ সেবন করা এবং লবণ কম খাওয়া প্রয়োজন। পুনরায় পরীক্ষার জন্য আগামী মাসে আসুন।",
};
