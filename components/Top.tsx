"use client";
import { useRef } from "react";
import { APP_NAME } from "@/lib/brand";
import { useAccount } from "./account/useAccount";
import { Languages } from "./FirstRun";
import { HowTo } from "./HowTo";
import { homeOf, part, person, PERSONS, PersonIcon, personOf, type Place } from "./places";
import { useAlso } from "./useAlso";
import { flip, useTheme } from "./theme";
import { useSettings } from "./useSettings";

/** The bar on the first screen of every part. Without `at` it is the home page. Elsewhere a line under it says who the part is for, leads back to choosing, and says how to use it. */
export function Top({ at }: { at?: Place }) {
  const { t } = useSettings(), also = useAlso(), me = useAccount(), menu = useRef<HTMLDialogElement>(null);
  const shut = () => menu.current?.close(), who = me?.player?.nickname || t("Log in"), to = at && personOf(at);
  return <><header className="top">
    <a className="brand" href="/"><Logo />{APP_NAME}</a>
    <Languages />
    <ThemeButton />
    {me?.open && <a className="who" href="/login">{who}</a>}
    <button className="burger" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} aria-label={t("Menu")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg><span>{t("Menu")}</span></button>
    {/* A tap beside the list lands on the dialog itself and closes it. */}
    <dialog className="menu" ref={menu} aria-label={t("Menu")} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}><div>
      <div className="menu-head"><b>{t("Who are you talking to?")}</b><button className="burger" onClick={shut} aria-label={t("Close")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
      <nav>{PERSONS.map((p) => <section key={p} className={`hue-${person(p).hue}`}><PersonIcon of={p} /><div><b>{t(person(p).title)}</b>
        {person(p).listener && <a href={homeOf(p)}>{t("Explain something")}</a>}
        {also(p).map((x) => <a key={x} href={part(x).href} aria-current={x === at ? "page" : undefined}>{t(part(x).title)}</a>)}</div></section>)}</nav>
      <div className="menu-end"><a className="wide link" href="/guide">{t("Guide")}</a>
        {me?.open && <a className="wide link" href="/login">{who}</a>}
        <ThemeButton row /></div>
    </div></dialog>
  </header>
  {to && <div className={`for-whom hue-${person(to).hue}`}><p className="talking"><PersonIcon of={to} /><span>{t(person(to).title)}</span><a href={homeOf(to)}>{t("Change")}</a></p><HowTo key={at} of={at!} greet /></div>}</>;
}
/** A sun or a moon in the bar; in a phone's menu, a `row` with its name. */
function ThemeButton({ row }: { row?: boolean }) {
  const { t } = useSettings(), dark = useTheme() === "dark", label = t(dark ? "Light mode" : "Dark mode");
  return <button className={row ? "wide theme-row" : "theme"} onClick={flip} aria-label={label} title={label}><svg viewBox="0 0 24 24" aria-hidden="true">{dark ? <path d="M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M19.100 4.900l-1.400 1.400M6.300 17.700l-1.400 1.400" /> : <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />}</svg>{row && label}</button>;
}
/** A speech bubble with a tick in it: said, and understood. */
const Logo = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 3h14a7 7 0 0 1 7 7v8a7 7 0 0 1-7 7h-7l-7.500 5.500V25A7 7 0 0 1 2 18v-8a7 7 0 0 1 7-7z" fill="var(--brand)" /><path d="M10 14.500l4.300 4.300L22.500 10" fill="none" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" /></svg>;
