"use client";
import { APP_NAME, MAKERS } from "@/lib/brand";
import { part, type Place } from "./places";
import { Logo } from "./Top";
import { useSettings } from "./useSettings";

/** Sarvam's own logo, unchanged, from docs.sarvam.ai. It is white, so it needs a dark ground, which the footer has. */
function Powered() {
  const { t } = useSettings();
  return <a className="powered" href="https://www.sarvam.ai" target="_blank" rel="noopener"><span>{t("Powered by")}</span><img src="/sarvam.svg" alt="Sarvam AI" width="101" height="28" /></a>;
}
const LINKS: readonly Place[] = ["health", "challenge", "letters", "stories", "mirror", "guide"];
/** The foot of every page: who made the app, and whose AI it runs on. The first page and the guide, which are read to the end, also get the name and the ways on (see .foot-more). */
export function Foot() {
  const { t } = useSettings();
  return <footer className="foot"><div>
    <div className="foot-more"><div><a className="brand" href="/"><Logo />{APP_NAME}</a><p>{t("Explain things in simple words")}</p></div>
      <nav aria-label={t("Menu")}>{LINKS.map((x) => <a key={x} href={part(x).href}>{t(part(x).title)}</a>)}</nav></div>
    <div className="foot-end"><div className="makers"><span>{t("Made by")}</span><p>{MAKERS.map((m) => <b key={m} lang="en">{m}</b>)}</p></div><Powered /></div>
  </div></footer>;
}
