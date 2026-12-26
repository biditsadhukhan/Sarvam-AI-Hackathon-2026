"use client";
import { useRef } from "react";
import { APP_NAME } from "@/lib/brand";
import { useAccount } from "./account/useAccount";
import { Languages } from "./FirstRun";
import { MicIcon, openGuide } from "./guide/Guide";
import { part, PlaceIcon, usePlaces, type Place } from "./places";
import { useSettings } from "./useSettings";

/** The bar on the first screen of every part. On a wide screen it lists the parts; on a phone they are in the menu, so nothing scrolls sideways. */
export function Top({ at }: { at: Place }) {
  const { t } = useSettings(), places = usePlaces(at), me = useAccount(), menu = useRef<HTMLDialogElement>(null);
  const shut = () => menu.current?.close(), who = me?.player?.nickname || t("Log in");
  return <header className="top">
    <a className="brand" href="/">{APP_NAME}</a>
    <nav>{places.filter((p) => !part(p).aside).map((p) => <a key={p} href={part(p).href} aria-current={p === at ? "page" : undefined}>{t(part(p).name)}</a>)}</nav>
    <Languages />
    <button className="ask-guide" onClick={openGuide} aria-label={t("Help")}><MicIcon /><span>{t("Help")}</span></button>
    {me?.open && <a className="who" href="/login">{who}</a>}
    <button className="burger" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} aria-label={t("Menu")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
    {/* A tap beside the list lands on the dialog itself and closes it. */}
    <dialog className="menu" ref={menu} aria-label={t("Menu")} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}><div>
      <div className="menu-head"><b>{t("Menu")}</b><button className="burger" onClick={shut} aria-label={t("Close")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
      <nav>{places.map((p) => <a key={p} className={`hue-${part(p).hue}`} href={part(p).href} aria-current={p === at ? "page" : undefined} onClick={(e) => { if (p === at) e.preventDefault(); shut(); }}>
        <PlaceIcon of={p} /><span><b>{t(part(p).name)}</b><small>{t(part(p).about)}</small></span></a>)}</nav>
      {me?.open && <a className="wide link" href="/login" onClick={shut}>{who}</a>}
    </div></dialog>
  </header>;
}
