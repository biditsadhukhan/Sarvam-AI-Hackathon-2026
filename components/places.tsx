import type { ReactNode } from "react";
import type { Listener } from "@/lib/explain/find";
import type { Lesson } from "@/lib/explain/topics";
import { type Text } from "@/lib/messages";
import { Portrait } from "./Listener";

/** Every part of the app besides explaining something, which is the home page itself. A new part is added here, and to the person it is for below. */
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
  stories: { href: "/letters?stories", title: "Story time", about: "Very short stories, told by a voice that laughs, whispers and calls out.", hue: "red", icon: <path d="M30 6a18 18 0 1 0 12 26A15 15 0 0 1 30 6zM38 8l1.5 4 4 1.5-4 1.5L38 19l-1.5-4-4-1.5 4-1.5z" /> },
  guide: { href: "/guide", title: "Guide", about: "Not sure where to start? Just ask.", hue: "teal", icon: <><circle cx="24" cy="24" r="18" /><path d="M18 19a6 6 0 1 1 8.500 5.500c-2 1-2.500 2-2.500 4.500M24 34v.5" /></> },
} as const satisfies Record<string, Part>;
export type Place = keyof typeof PLACES;
export const part = (p: Place): Part => PLACES[p];

export const isPlace = (x: string): x is Place => Object.hasOwn(PLACES, x);
export const PlaceIcon = ({ of }: { of: Place }) => <svg viewBox="0 0 48 48" aria-hidden="true">{part(of).icon}</svg>;

/**
 * Who the app helps you talk to. This is the one choice that everything else follows from: the home page, the bar and the menu are all made from it.
 * With a `listener` you can explain something to them; `also` lists the other parts for the same person.
 */
type Someone = { title: Text; /** The same as something to do, on the first page. */ does: Text; about: Text; hue: string; listener?: Listener; also: readonly Place[]; /** What is chosen until you choose. A topic or a part. */ first: string };
export const PEOPLE = {
  patient: { title: "A patient", does: "Explain to a patient", about: "An illness, a medicine or a prescription", hue: "teal", listener: "patient", also: ["health"], first: "bp" },
  customer: { title: "A customer", does: "Explain to a customer", about: "An insurance policy, in simple words", hue: "blue", listener: "customer", also: [], first: "waiting" },
  grandmother: { title: "My grandmother", does: "Talk to your grandmother", about: "In words she knows, or play the funny challenge", hue: "pink", listener: "grandmother", also: ["challenge"], first: "scam" },
  child: { title: "My child", does: "Teach your child", about: "Letters and very short stories", hue: "purple", also: ["letters", "stories"], first: "letters" },
  news: { title: "Radio listeners", does: "Explain the news", about: "News that everyone can follow", hue: "red", listener: "news", also: [], first: "bp" },
  me: { title: "Just me", does: "Check your own words", about: "See which words you borrow, and practise easier ones", hue: "green", also: ["mirror", "words", "code", "practise", "games"], first: "mirror" },
} as const satisfies Record<string, Someone>;
export type Person = keyof typeof PEOPLE;
export const PERSONS = Object.keys(PEOPLE) as Person[];
export const person = (p: Person): Someone => PEOPLE[p];
export const isPerson = (x: unknown): x is Person => typeof x === "string" && Object.hasOwn(PEOPLE, x);
export const homeOf = (p: Person) => `/?to=${p}`;
export const lessonOf = ({ listener, topic }: Lesson) => `${homeOf(listener)}&lesson=${topic.id}`;
/**
 * The six problems the app works on. In each of them someone is left out by words they do not know. The first page and the menu are both made from
 * this list. `skill` is what you learn there; `talk` leads to explaining something to that person.
 */
type Need = { id: string; title: Text; problem: Text; skill: Text; of: Person; hue: string; talk?: true; parts: readonly Place[] };
export const NEEDS = [
  { id: "clinic", title: "At the clinic", problem: "The patient nods. At home they do not know which medicine to take, or why.", skill: "Explain an illness and its medicines", of: "patient", hue: "teal", talk: true, parts: ["health"] },
  { id: "insurance", title: "Selling insurance", problem: "The customer signs. What is not covered comes out only when they need the money.", skill: "Explain a policy before it is signed", of: "customer", hue: "blue", talk: true, parts: [] },
  { id: "grandmother", title: "With your grandmother", problem: "She does not know what an OTP is for. The caller who asks for it knows that.", skill: "Explain fake calls, phone payments and AI", of: "grandmother", hue: "pink", talk: true, parts: ["challenge"] },
  { id: "code", title: "When code is explained in English", problem: "You can think like a programmer, but almost every explanation of code is in English.", skill: "Read a real project, line by line", of: "me", hue: "blue", parts: ["code"] },
  { id: "child", title: "With your child", problem: "The child speaks {language} at home, but cannot read its letters.", skill: "Teach the first letters, from your own day", of: "child", hue: "purple", parts: ["letters", "stories"] },
  { id: "own", title: "In your own words", problem: "You start a sentence in {language}, and English words slip in.", skill: "Find your own everyday words again", of: "me", hue: "green", parts: ["mirror", "practise", "games"] },
] as const satisfies readonly Need[];
export const needs: readonly Need[] = NEEDS;
export const personOf = (at: Place) => PERSONS.find((p) => person(p).also.includes(at));
export const PersonIcon = Portrait;
