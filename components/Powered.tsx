"use client";
import { MAKERS } from "@/lib/brand";
import { useSettings } from "./useSettings";

/** Sarvam's own logo, unchanged, from docs.sarvam.ai. The white one is for a dark ground, which the footer always has. `plain`: in one line on the page itself, where the black one stands in for it by day. */
export function Powered({ plain }: { plain?: true }) {
  const { t } = useSettings();
  return <a className={`powered ${plain ? "plain" : ""}`} href="https://www.sarvam.ai" target="_blank" rel="noopener"><span>{t("Powered by")}</span>
    {plain && <img className="by-day" src="/sarvam-black.svg" alt="Sarvam AI" width="101" height="28" />}<img className={plain && "by-night"} src="/sarvam.svg" alt="Sarvam AI" width="101" height="28" /></a>;
}
/** The foot of every page: who made the app, and whose AI it runs on. The ways to the other parts are in the menu, so they are not repeated here. */
export function Foot() {
  const { t } = useSettings();
  return <footer className="foot"><div><div className="makers"><span>{t("Made by")}</span><p>{MAKERS.map((m) => <b key={m} lang="en">{m}</b>)}</p></div><Powered /></div></footer>;
}
