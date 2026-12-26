import type { ReactNode } from "react";
import type { Listener } from "@/lib/explain/find";
import { type Text } from "@/lib/messages";

/** Every part of the app besides explaining something, which is the home page itself. A new part is added here, and to the person it is for below. */
type Part = { href: string; title: Text; about: Text; hue: string; icon: ReactNode; /** Waits for words a speaker has checked. */ waits?: true; };
export const PLACES = {
  mirror: { href: "/mirror", title: "Which words do I borrow?", about: "Talk for half a minute. See which words you borrowed, and from where.", hue: "blue", icon: <><circle cx="24" cy="18" r="13" /><path d="M24 31v11M15 42h18M18 14c2-3 5-4 8-4" /></> },
  challenge: { href: "/challenge", title: "The grandmother challenge", about: "Half a minute, only {language}. Can you do it?", hue: "yellow", icon: <path d="M14 6h20v12a10 10 0 0 1-20 0zM14 10H6c0 8 3 11 8 11M34 10h8c0 8-3 11-8 11M24 28v8M15 42h18M18 42c0-4 2-6 6-6s6 2 6 6" /> },
  health: { href: "/health", title: "Explain a prescription", about: "For health workers. A voice explains the medicines and checks that the patient understood.", hue: "teal", icon: <path d="M10 5h20l8 8v30H10zM30 5v8h8M24 19v12M18 25h12M17 37h14" /> },
  words: { href: "/practice", title: "My practice", about: "The hard words you said come back until the easy ones come first.", hue: "yellow", icon: <path d="M9 24a15 15 0 1 1 5 11M9 40v-7h7M24 15v10l7 4" /> },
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
type Someone = { title: Text; hue: string; listener?: Listener; also: readonly Place[]; /** What is chosen until you choose. A topic or a part. */ first: string; icon: ReactNode };
export const PEOPLE = {
  patient: { title: "A patient", hue: "teal", listener: "patient", also: ["health"], first: "bp", icon: <><circle cx="20" cy="15" r="8" /><path d="M5 42c0-10 6-15 15-15 4 0 7 1 9 2M37 27v14M30 34h14" /></> },
  customer: { title: "A customer", hue: "blue", listener: "customer", also: [], first: "waiting", icon: <><circle cx="20" cy="15" r="8" /><path d="M5 42c0-10 6-15 15-15M28 25h15v18H28zM32 31h7M32 37h7" /></> },
  grandmother: { title: "My grandmother", hue: "gold", listener: "grandmother", also: ["challenge"], first: "challenge", icon: <><circle cx="24" cy="19" r="9" /><circle cx="24" cy="6" r="4" /><path d="M8 43c0-9 6-14 16-14s16 5 16 14M24 29l-5 14" /><circle cx="20.500" cy="19" r="2.500" /><circle cx="27.500" cy="19" r="2.500" /></> },
  child: { title: "My child", hue: "purple", also: ["letters", "stories"], first: "letters", icon: <><circle cx="24" cy="20" r="11" /><path d="M24 9c0-4 3-6 6-5M20 23c2 3 6 3 8 0M20 17v.5M28 17v.5M13 43c0-7 4-11 11-11s11 4 11 11" /></> },
  news: { title: "Radio listeners", hue: "red", listener: "news", also: [], first: "bp", icon: <><path d="M6 17h36v24H6zM12 17L34 6" /><circle cx="17" cy="29" r="6" /><path d="M29 25h8M29 33h8" /></> },
  me: { title: "Just me", hue: "green", also: ["mirror", "words", "practise", "games"], first: "mirror", icon: PLACES.mirror.icon },
} as const satisfies Record<string, Someone>;
export type Person = keyof typeof PEOPLE;
export const PERSONS = Object.keys(PEOPLE) as Person[];
export const person = (p: Person): Someone => PEOPLE[p];
export const isPerson = (x: unknown): x is Person => typeof x === "string" && Object.hasOwn(PEOPLE, x);
export const homeOf = (p: Person) => `/?to=${p}`;
export const personOf = (at: Place) => PERSONS.find((p) => person(p).also.includes(at));
export const PersonIcon = ({ of }: { of: Person }) => <svg viewBox="0 0 48 48" aria-hidden="true">{person(of).icon}</svg>;
