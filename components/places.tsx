"use client";
import type { ReactNode } from "react";
import { type Text } from "@/lib/messages";
import { useReady } from "./FirstRun";
import { useSettings } from "./useSettings";

/** Every part of the app, for the bar, the menu and the cards on the home page. A new part is added here only. */
type Part = { href: string; name: Text; title: Text; about: Text; hue: string; icon: ReactNode; /** Waits for words a speaker has checked. */ waits?: true; /** In the menu and on the cards, but not in the bar. */ aside?: true };
export const PLACES = {
  mirror: { href: "/", name: "Mirror", title: "Mirror", about: "Talk for half a minute. See which words you borrowed, and from where.", hue: "blue", icon: <><circle cx="24" cy="18" r="13" /><path d="M24 31v11M15 42h18M18 14c2-3 5-4 8-4" /></> },
  challenge: { href: "/challenge", name: "Challenge", title: "The grandmother challenge", about: "Half a minute, only {language}. Can you do it?", hue: "yellow", icon: <path d="M14 6h20v12a10 10 0 0 1-20 0zM14 10H6c0 8 3 11 8 11M34 10h8c0 8-3 11-8 11M24 28v8M15 42h18M18 42c0-4 2-6 6-6s6 2 6 6" /> },
  health: { href: "/health", name: "Health", title: "Explain a prescription", about: "For health workers. A voice explains the medicines and checks that the patient understood.", hue: "teal", icon: <path d="M10 5h20l8 8v30H10zM30 5v8h8M24 19v12M18 25h12M17 37h14" /> },
  explain: { href: "/explain", name: "Explain", title: "Will they understand you?", about: "See which words your listener may miss, then say it again.", hue: "blue", icon: <path d="M5 8h28v20H17l-8 7v-7H5zM37 17h6v18h-4v6l-7-6H21M12 15h14M12 21h9" /> },
  practise: { href: "/learn", name: "Practise", title: "Listen and repeat", about: "Listen first, then say it", hue: "green", waits: true, icon: <path d="M8 20v8h7l10 8V12l-10 8zM32 18a9 9 0 0 1 0 12M37 12a17 17 0 0 1 0 24" /> },
  games: { href: "/game/play", name: "Games", title: "Word game", about: "You know “chair”. Do you know the other word too?", hue: "gold", waits: true, icon: <path d="M6 14h22v16H6zM20 30v4h22V18H28M12 22h10M34 26h2" /> },
  letters: { href: "/letters", name: "Letters", title: "Letters", about: "One {language} letter a day, from what your child did today.", hue: "purple", icon: <path d="M24 12c-5-4-11-5-19-5v30c8 0 14 1 19 5 5-4 11-5 19-5V7c-8 0-14 1-19 5zM24 12v30M11 16c3 0 5 .5 8 2M11 24c3 0 5 .5 8 2" /> },
  stories: { href: "/letters?stories", name: "Story time", title: "Story time", about: "Very short stories, told by a voice that laughs, whispers and calls out.", hue: "red", aside: true, icon: <path d="M30 6a18 18 0 1 0 12 26A15 15 0 0 1 30 6zM38 8l1.5 4 4 1.5-4 1.5L38 19l-1.5-4-4-1.5 4-1.5z" /> },
  guide: { href: "/guide", name: "Guide", title: "Guide", about: "Not sure where to start? Just ask.", hue: "teal", icon: <><circle cx="24" cy="24" r="18" /><path d="M18 19a6 6 0 1 1 8.500 5.500c-2 1-2.500 2-2.500 4.500M24 34v.5" /></> },
} as const satisfies Record<string, Part>;
export type Place = keyof typeof PLACES;
export const part = (p: Place): Part => PLACES[p];

/** The parts to show. Practise and Games wait for reviewed words, except on their own page. */
export function usePlaces(at?: Place) {
  const { language } = useSettings(), ready = useReady().includes(language);
  return (Object.keys(PLACES) as Place[]).filter((p) => p === at || ready || !part(p).waits);
}
export const PlaceIcon = ({ of }: { of: Place }) => <svg viewBox="0 0 48 48" aria-hidden="true">{part(of).icon}</svg>;
