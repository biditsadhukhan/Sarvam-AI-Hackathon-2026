"use client";
import { MAKERS, type Maker } from "@/lib/brand";
import { useSettings } from "./useSettings";

/** Sarvam's own logo, unchanged, from docs.sarvam.ai. The white one is for a dark ground, which the footer always has. `plain`: in one line on the page itself, where the black one stands in for it by day. */
export function Powered({ plain }: { plain?: true }) {
  const { t } = useSettings();
  return <a className={`powered ${plain ? "plain" : ""}`} href="https://www.sarvam.ai" target="_blank" rel="noopener"><span>{t("Powered by")}</span>
    {plain && <img className="by-day" src="/sarvam-black.svg" alt="Sarvam AI" width="101" height="28" />}<img className={plain && "by-night"} src="/sarvam.svg" alt="Sarvam AI" width="101" height="28" /></a>;
}
/** The icons of GitHub, LinkedIn and a globe are from Lucide (lucide.dev, ISC License), as on Bidit's own site. */
const ICONS = {
  github: <><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></>,
  linkedin: <><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" /></>,
  site: <><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></>,
};
function Signature({ of }: { of: Maker }) {
  return <li lang="en"><b>{of.name}</b><p>{(["linkedin", "github", "site"] as const).map((x) => {
    const icon = x === "site" && of.mark ? <img src={of.mark} alt="" width="44" height="44" /> : <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[x]}</svg>;
    if (!of[x]) return <span key={x} aria-hidden="true">{icon}</span>;
    const says = x === "site" ? of.site.replace(/^https?:\/\/|\/$/g, "") : `${x === "github" ? "GitHub" : "LinkedIn"}: ${of.name}`;
    return <a key={x} href={of[x]} target="_blank" rel="noopener" aria-label={says} title={says}>{icon}</a>; })}</p></li>;
}
/** The foot of every page: who made the app, and whose AI it runs on. The ways to the other parts are in the menu, so they are not repeated here. */
export function Foot() {
  const { t } = useSettings();
  return <footer className="foot"><div><div className="makers"><span>{t("Made by")}</span><ul>{MAKERS.map((m) => <Signature key={m.name} of={m} />)}</ul></div><Powered /></div></footer>;
}
