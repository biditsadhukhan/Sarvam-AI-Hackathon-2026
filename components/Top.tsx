"use client";
import { useRef } from "react";
import { APP_NAME } from "@/lib/brand";
import { useAccount } from "./account/useAccount";
import { Languages } from "./FirstRun";
import { HowTo } from "./HowTo";
import { need, NeedIcon, needOf, needs, part, type NeedId, type Place } from "./places";
import { flip, useTheme } from "./theme";
import { useSettings } from "./useSettings";

/**
 * The bar on the first screen of every page. Without `at` or `problem` it is the home page. Elsewhere a line under it says where you are, from the home page
 * down, and every step but the last leads back there. `at` is a part of the app; `here` names something below a problem.
 */
export function Top({ at, problem, here }: { at?: Place; problem?: NeedId; here?: string }) {
  const { t, num } = useSettings(), me = useAccount(), menu = useRef<HTMLDialogElement>(null);
  const shut = () => menu.current?.close(), who = me?.player?.nickname || t("Log in"), of = problem ? need(problem) : at && needOf(at);
  const last = here ?? (at && of?.id !== at ? t(part(at).title) : undefined), title = of && `${num(needs.indexOf(of) + 1)}. ${t(of.title)}`;
  const link = (x: Place) => <a className="wide link" href={part(x).href} aria-current={x === at ? "page" : undefined}>{t(part(x).title)}</a>;
  return <><header className="top">
    <a className="brand" href="/"><Logo />{APP_NAME}</a>
    <Languages />
    <ThemeButton />
    {me?.open && <a className="who" href="/login">{who}</a>}
    <button className="burger" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} aria-label={t("Menu")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg><span>{t("Menu")}</span></button>
    {/* A tap beside the list lands on the dialog itself and closes it. */}
    <dialog className="menu" ref={menu} aria-label={t("Menu")} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}><div>
      <div className="menu-head"><b>{t("Menu")}</b><button className="burger" onClick={shut} aria-label={t("Close")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
      <nav>{needs.map((x, i) => <a key={x.id} className={`hue-${x.hue}`} href={`/${x.id}`} aria-current={x !== of ? undefined : last ? "true" : "page"}><NeedIcon of={x} /><span><b>{num(i + 1)}. {t(x.title)}</b><small>{t(x.skill)}</small></span></a>)}</nav>
      <div className="menu-end">{link("agent")}{link("words")}{link("guide")}
        {me?.open && <a className="wide link" href="/login">{who}</a>}</div>
    </div></dialog>
  </header>
  {(of || last) && <div className={`where hue-${of?.hue ?? "blue"}`}><nav aria-label={t("You are here")}><ol><li><a href="/">{t("Home")}</a></li>
    {title && <li>{last ? <a href={`/${of!.id}`}>{title}</a> : <span aria-current="page">{title}</span>}</li>}{last && <li><span aria-current="page">{last}</span></li>}</ol></nav>
    {at && <HowTo key={at} of={at} greet={at !== "agent"} />}</div>}</>;
}
/** A sun or a moon in the bar. */
function ThemeButton() {
  const { t } = useSettings(), dark = useTheme() === "dark", label = t(dark ? "Light mode" : "Dark mode");
  return <button className="theme" onClick={flip} aria-label={label} title={label}><svg viewBox="0 0 24 24" aria-hidden="true">{dark ? <path d="M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M19.100 4.900l-1.400 1.400M6.300 17.700l-1.400 1.400" /> : <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />}</svg></button>;
}
/** A speech bubble with a tick in it: said, and understood. */
const Logo = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 3h14a7 7 0 0 1 7 7v8a7 7 0 0 1-7 7h-7l-7.500 5.500V25A7 7 0 0 1 2 18v-8a7 7 0 0 1 7-7z" fill="var(--logo)" /><path d="M10 14.500l4.300 4.300L22.500 10" fill="none" stroke="#fff" strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" /></svg>;
