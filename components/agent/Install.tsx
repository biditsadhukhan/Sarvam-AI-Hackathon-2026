"use client";
import { useEffect, useState } from "react";
import { useSettings } from "../useSettings";

type Offer = Event & { prompt: () => Promise<unknown> };
/** Keeps the app on the home screen. Only browsers that can do it say so, and only then is there a button. */
export function Install() {
  const { t } = useSettings(), [offer, setOffer] = useState<Offer | null>(null);
  useEffect(() => {
    const can = (e: Event) => { e.preventDefault(); setOffer(e as Offer); }, done = () => setOffer(null);
    addEventListener("beforeinstallprompt", can); addEventListener("appinstalled", done);
    return () => { removeEventListener("beforeinstallprompt", can); removeEventListener("appinstalled", done); };
  }, []);
  return offer && <section className="install"><h2>{t("Keep it on your phone")}</h2><p>{t("With the app on your home screen you can share any message to it, and the agent explains it to someone for you.")}</p>
    <button className="wide" onClick={() => { offer.prompt().then(() => setOffer(null), () => setOffer(null)); }}>{t("Add to the home screen")}</button></section>;
}
