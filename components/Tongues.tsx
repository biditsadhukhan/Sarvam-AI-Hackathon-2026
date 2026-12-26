"use client";
import { LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";
import { pick, useSettings } from "./useSettings";

/** The language you speak: a list on a phone, all ten in a row where there is room. */
export function Tongues() {
  const { screens, language, t } = useSettings(), speak = (l: Language) => { pick(l, screens).catch(() => {}); };
  return <><label className="tongue">{t("The language you speak")}<select value={language} onChange={(e) => speak(e.target.value as Language)}>{LANGUAGE_LIST.map((l) => <option key={l} value={l} lang={LANGUAGES[l].tag}>{LANGUAGES[l].name}</option>)}</select></label>
    <div className="tongues" role="group" aria-label={t("The language you speak")}>{LANGUAGE_LIST.map((l) =>
      <button key={l} lang={LANGUAGES[l].tag} aria-pressed={l === language} aria-label={`${LANGUAGES[l].name}, ${LANGUAGES[l].en}`} onClick={() => speak(l)}>{LANGUAGES[l].name}</button>)}</div></>;
}
