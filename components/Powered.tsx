"use client";
import { MAKERS } from "@/lib/brand";
import { useSettings } from "./useSettings";

/** Sarvam's own logo, unchanged, from docs.sarvam.ai. It is white, so it needs a dark ground, which the footer has. */
function Powered() {
  const { t } = useSettings();
  return <a className="powered" href="https://www.sarvam.ai" target="_blank" rel="noopener"><span>{t("Powered by")}</span><img src="/sarvam.svg" alt="Sarvam AI" width="101" height="28" /></a>;
}
/** The foot of every page: who made the app, and whose AI it runs on. The ways to the other parts are in the menu, so they are not repeated here. */
export function Foot() {
  const { t } = useSettings();
  return <footer className="foot"><div><div className="makers"><span>{t("Made by")}</span><p>{MAKERS.map((m) => <b key={m} lang="en">{m}</b>)}</p></div><Powered /></div></footer>;
}
