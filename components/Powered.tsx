"use client";
import { MAKERS } from "@/lib/brand";
import { useSettings } from "./useSettings";

/** Sarvam's own logo, unchanged, from docs.sarvam.ai. */
export function Powered() {
  const { t } = useSettings();
  return <a className="powered" href="https://www.sarvam.ai" target="_blank" rel="noopener"><span>{t("Powered by")}</span><img src="/sarvam.svg" alt="Sarvam AI" width="101" height="28" /></a>;
}
export function Foot() {
  const { t } = useSettings();
  return <footer className="foot"><p>{t("Made by {names}", { names: MAKERS.join(" & ") })}</p><a href="/guide">{t("Guide")}</a><Powered /></footer>;
}
