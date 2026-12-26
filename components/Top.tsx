"use client";
import { useRef } from "react";
import { APP_NAME } from "@/lib/brand";
import { useAccount } from "./account/useAccount";
import { Languages } from "./FirstRun";
import { MicIcon, openGuide } from "./guide/Guide";
import { homeOf, part, person, PERSONS, PersonIcon, personOf, type Place } from "./places";
import { useAlso } from "./useAlso";
import { useSettings } from "./useSettings";

/** The bar on the first screen of every part. Without `at` it is the home page. Elsewhere a line under it says who the part is for, and leads back to choosing. */
export function Top({ at }: { at?: Place }) {
  const { t } = useSettings(), also = useAlso(), me = useAccount(), menu = useRef<HTMLDialogElement>(null);
  const shut = () => menu.current?.close(), who = me?.player?.nickname || t("Log in"), to = at && personOf(at);
  return <><header className="top">
    <a className="brand" href="/">{APP_NAME}</a>
    <Languages />
    <button className="ask-guide" onClick={openGuide} aria-label={t("Help")}><MicIcon /><span>{t("Help")}</span></button>
    {me?.open && <a className="who" href="/login">{who}</a>}
    <button className="burger" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} aria-label={t("Menu")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
    {/* A tap beside the list lands on the dialog itself and closes it. */}
    <dialog className="menu" ref={menu} aria-label={t("Menu")} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}><div>
      <div className="menu-head"><b>{t("Who are you talking to?")}</b><button className="burger" onClick={shut} aria-label={t("Close")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
      <nav>{PERSONS.map((p) => <section key={p} className={`hue-${person(p).hue}`}><PersonIcon of={p} /><div><b>{t(person(p).title)}</b>
        {person(p).listener && <a href={homeOf(p)}>{t("Explain something")}</a>}
        {also(p).map((x) => <a key={x} href={part(x).href} aria-current={x === at ? "page" : undefined}>{t(part(x).title)}</a>)}</div></section>)}</nav>
      <a className="wide link" href="/guide">{t("Guide")}</a>
      {me?.open && <a className="wide link" href="/login">{who}</a>}
    </div></dialog>
  </header>
  {to && <p className={`talking hue-${person(to).hue}`}><PersonIcon of={to} /><span>{t(person(to).title)}</span><a href={homeOf(to)}>{t("Change")}</a></p>}</>;
}
