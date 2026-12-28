import type { ReactNode } from "react";
import type { Listener } from "@/lib/explain/find";
import { LESSONS, type Lesson } from "@/lib/explain/topics";
import { type Text } from "@/lib/messages";
import { Portrait } from "./Listener";

/** Every part of the app besides the lessons. A new part is added here, and to the problem it belongs to below. */
type Part = { href: string; title: Text; about: Text; hue: string; icon: ReactNode; /** Waits for words a speaker has checked. */ waits?: true; };
export const PLACES = {
  mirror: { href: "/mirror", title: "Which words do I borrow?", about: "Talk for half a minute. See which words you borrowed, and from where.", hue: "blue", icon: <><circle cx="24" cy="18" r="13" /><path d="M24 31v11M15 42h18M18 14c2-3 5-4 8-4" /></> },
  challenge: { href: "/challenge", title: "The grandmother challenge", about: "Half a minute, only {language}. Can you do it?", hue: "pink", icon: <path d="M14 6h20v12a10 10 0 0 1-20 0zM14 10H6c0 8 3 11 8 11M34 10h8c0 8-3 11-8 11M24 28v8M15 42h18M18 42c0-4 2-6 6-6s6 2 6 6" /> },
  health: { href: "/health", title: "Explain a prescription", about: "For health workers. A voice explains the medicines and checks that the patient understood.", hue: "teal", icon: <path d="M10 5h20l8 8v30H10zM30 5v8h8M24 19v12M18 25h12M17 37h14" /> },
  words: { href: "/practice", title: "My practice", about: "Practise the easier words, until they are the first ones you think of.", hue: "yellow", icon: <path d="M9 24a15 15 0 1 1 5 11M9 40v-7h7M24 15v10l7 4" /> },
  code: { href: "/code", title: "Read code in your own language", about: "Open a public project. See its map, and hear what every part, file and line does.", hue: "blue", icon: <path d="M16 14L6 24l10 10M32 14l10 10-10 10M28 9l-8 30" /> },
  practise: { href: "/learn", title: "Listen and repeat", about: "Listen first, then say it", hue: "green", waits: true, icon: <path d="M8 20v8h7l10 8V12l-10 8zM32 18a9 9 0 0 1 0 12M37 12a17 17 0 0 1 0 24" /> },
  games: { href: "/game/play", title: "Word game", about: "You know “chair”. Do you know the other word too?", hue: "gold", waits: true, icon: <path d="M6 14h22v16H6zM20 30v4h22V18H28M12 22h10M34 26h2" /> },
  letters: { href: "/letters", title: "Letters", about: "One {language} letter a day, from what your child did today.", hue: "purple", icon: <path d="M24 12c-5-4-11-5-19-5v30c8 0 14 1 19 5 5-4 11-5 19-5V7c-8 0-14 1-19 5zM24 12v30M11 16c3 0 5 .5 8 2M11 24c3 0 5 .5 8 2" /> },
  stories: { href: "/stories", title: "Story time", about: "Very short stories, told by a voice that laughs, whispers and calls out.", hue: "red", icon: <path d="M30 6a18 18 0 1 0 12 26A15 15 0 0 1 30 6zM38 8l1.5 4 4 1.5-4 1.5L38 19l-1.5-4-4-1.5 4-1.5z" /> },
  guide: { href: "/guide", title: "Guide", about: "Not sure where to start? Just ask.", hue: "teal", icon: <><circle cx="24" cy="24" r="18" /><path d="M18 19a6 6 0 1 1 8.500 5.500c-2 1-2.500 2-2.500 4.500M24 34v.5" /></> },
} as const satisfies Record<string, Part>;
export type Place = keyof typeof PLACES;
export const part = (p: Place): Part => PLACES[p];

export const isPlace = (x: string): x is Place => Object.hasOwn(PLACES, x);
export const PlaceIcon = ({ of }: { of: Place }) => <svg viewBox="0 0 48 48" aria-hidden="true">{part(of).icon}</svg>;

/** Who listens. What is explained to them is found and judged for a `listener`; the child and yourself only need a picture. */
type Someone = { title: Text; /** The same as something to do. */ does?: Text; hue: string; listener?: Listener };
export const PEOPLE = {
  patient: { title: "A patient", does: "Explain to a patient", hue: "teal", listener: "patient" },
  customer: { title: "A customer", does: "Explain to a customer", hue: "blue", listener: "customer" },
  grandmother: { title: "My grandmother", does: "Talk to your grandmother", hue: "pink", listener: "grandmother" },
  child: { title: "My child", hue: "purple" },
  news: { title: "Radio listeners", does: "Explain the news", hue: "red", listener: "news" },
  me: { title: "Just me", hue: "green" },
} as const satisfies Record<string, Someone>;
export type Person = keyof typeof PEOPLE;
export const PERSONS = Object.keys(PEOPLE) as Person[];
export const person = (p: Person): Someone => PEOPLE[p];

/**
 * The six problems the app works on. In each of them the knowledge or the feeling is there, but the words do not reach the person. Each has a page of its own at its `id`, and
 * everything else belongs to exactly one of them: its lessons one level below (`/clinic/bp`), its `parts`, and `free`, for explaining something
 * that is not a lesson. The first page, the menu and the line that says where you are all come from this list.
 */
export type Need = { id: string; title: Text; problem: Text; skill: Text; of: Person; hue: string; parts: readonly Place[]; free?: { slug: string; to: Person; title: Text; about: Text } };
const YOURS = { slug: "own", title: "Explain something of your own", about: "Say or write what you want to tell someone. The app marks the words they may not know and offers easier ones." } as const;
export const NEEDS = [
  { id: "clinic", title: "At the clinic", problem: "The patient nods. At home they do not know which medicine to take, or why.", skill: "Explain an illness and its medicines", of: "patient", hue: "teal", parts: ["health"], free: { ...YOURS, to: "patient" } },
  { id: "insurance", title: "Selling insurance", problem: "The customer signs. What is not covered comes out only when they need the money.", skill: "Explain a policy before it is signed", of: "customer", hue: "blue", parts: [], free: { ...YOURS, to: "customer" } },
  { id: "grandmother", title: "With your grandmother", problem: "She does not know what an OTP is for. The caller who asks for it knows that.", skill: "Explain fake calls, phone payments and AI", of: "grandmother", hue: "pink", parts: ["challenge"], free: { ...YOURS, to: "grandmother" } },
  { id: "code", title: "When code is explained in English", problem: "You can think like a programmer, but almost every explanation of code is in English.", skill: "Read a real project, line by line", of: "me", hue: "blue", parts: ["code"] },
  { id: "child", title: "With your child", problem: "The child speaks {language} at home, but cannot read its letters.", skill: "Teach the first letters, from your own day", of: "child", hue: "purple", parts: ["letters", "stories"] },
  { id: "own-words", title: "In your own words", problem: "You start a sentence in {language}, and English words slip in.", skill: "Find your own everyday words again", of: "me", hue: "green", parts: ["mirror", "practise", "games"], free: { slug: "news", to: "news", title: "Explain the news", about: "News that everyone can follow" } },
] as const satisfies readonly Need[];
export type NeedId = (typeof NEEDS)[number]["id"];
/** The same six, by which way the words go: from you to someone, from someone to you, and on to the next one who will speak your language. */
export const WAYS: readonly { title: Text; about: Text; of: readonly NeedId[] }[] = [
  { title: "You explain to someone", about: "You know what you mean. They may understand something else.", of: ["clinic", "insurance", "grandmother"] },
  { title: "Someone explains to you", about: "What stops you is not the subject. It is the language.", of: ["code"] },
  { title: "You pass your language on", about: "We first heard love, worry and anger in our mother tongue. Keep it close, for you and your child.", of: ["child", "own-words"] },
];
export const needs: readonly Need[] = NEEDS;
export const need = (id: NeedId): Need => needs.find((x) => x.id === id)!;
export const needOf = (at: Place) => needs.find((x) => x.parts.includes(at));
/** Reading code is a problem and a part at once, so its page is the part itself. */
export const PAGES = NEEDS.map((x) => x.id).filter((id) => id !== "code");
export const lessonsOf = (x: Need) => LESSONS.filter((l) => l.listener === x.of);
/** What lies one level below a problem. */
export const slugsOf = (x: Need) => [...lessonsOf(x).map((l) => l.topic.id), ...(x.free ? [x.free.slug] : [])];

/** The page for talking to someone. */
const HOMES: Record<Person, string> = { patient: "/clinic", customer: "/insurance", grandmother: "/grandmother", child: "/child", news: "/own-words/news", me: "/own-words" };
export const homeOf = (p: Person) => HOMES[p];
export const lessonOf = ({ listener, topic }: Lesson) => `${homeOf(listener)}/${topic.id}`;
export const PersonIcon = Portrait;
export const NeedIcon = ({ of }: { of: Need }) => (of.id === "code" ? <PlaceIcon of="code" /> : <PersonIcon of={of.of} />);

/** Something is done: a lesson learned, a letter met. */
export const Tick = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.500 4.500L19 7" /></svg>;
