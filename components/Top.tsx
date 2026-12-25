"use client";
import { APP_NAME } from "@/lib/brand";
import type { Text } from "@/lib/messages";
import { Languages, useReady } from "./FirstRun";
import { useSettings } from "./useSettings";

const PLACES = { mirror: ["/", "Mirror"], explain: ["/explain", "Explain"], practise: ["/learn", "Practise"], games: ["/game/play", "Games"], letters: ["/letters", "Letters"] } as const satisfies Record<string, readonly [string, Text]>;
export type Place = keyof typeof PLACES;

/** The same bar on the first screen of every part, so each part is one tap from the others. Practise and Games wait for reviewed words. */
export function Top({ at }: { at: Place }) {
  const { language, t } = useSettings(), ready = useReady().includes(language);
  return <header className="top">
    <a className="brand" href="/">{APP_NAME}</a>
    <nav>{(Object.keys(PLACES) as Place[]).filter((p) => p === at || ready || p === "mirror" || p === "explain" || p === "letters").map((p) =>
      <a key={p} href={PLACES[p][0]} aria-current={p === at ? "page" : undefined}>{t(PLACES[p][1])}</a>)}</nav>
    <Languages />
  </header>;
}
