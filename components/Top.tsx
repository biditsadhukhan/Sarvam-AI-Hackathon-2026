"use client";
import { APP_NAME } from "@/lib/brand";
import type { Text } from "@/lib/messages";
import { useAccount } from "./account/useAccount";
import { MicIcon, openGuide } from "./guide/Guide";
import { Languages, useReady } from "./FirstRun";
import { useSettings } from "./useSettings";

const PLACES = { mirror: ["/", "Mirror"], challenge: ["/challenge", "Challenge"], health: ["/health", "Health"], explain: ["/explain", "Explain"], practise: ["/learn", "Practise"], games: ["/game/play", "Games"], letters: ["/letters", "Letters"], guide: ["/guide", "Guide"] } as const satisfies Record<string, readonly [string, Text]>;
export type Place = keyof typeof PLACES;

/** The same bar on the first screen of every part, so each part is one tap from the others. Practise and Games wait for reviewed words. */
export function Top({ at }: { at: Place }) {
  const { language, t } = useSettings(), ready = useReady().includes(language), me = useAccount();
  return <header className="top">
    <a className="brand" href="/">{APP_NAME}</a>
    <nav>{(Object.keys(PLACES) as Place[]).filter((p) => p === at || ready || (p !== "practise" && p !== "games")).map((p) =>
      <a key={p} href={PLACES[p][0]} aria-current={p === at ? "page" : undefined}>{t(PLACES[p][1])}</a>)}</nav>
    <Languages />
    <button className="ask-guide" onClick={openGuide} aria-label={t("Help")}><MicIcon /><span>{t("Help")}</span></button>
    {me?.open && <a className="who" href="/login">{me.player?.nickname || t("Log in")}</a>}
  </header>;
}
