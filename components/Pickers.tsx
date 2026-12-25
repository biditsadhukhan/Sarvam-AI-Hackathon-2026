import { LANGUAGES, type Language } from "@/lib/game/languages";
import type { T } from "./game/shared";

/** Changes the language of the screens. It is labelled in the language it switches to. */
export const AppLanguage = ({ english, onSwitch }: { english: boolean; onSwitch: () => void }) =>
  <button className="text" lang={english ? "bn" : "en"} style={{ marginLeft: "auto" }} onClick={onSwitch}>{english ? "বাংলা" : "English"}</button>;

export const LearnLanguage = ({ t, language, onPick }: { t: T; language: Language; onPick: (l: Language) => void }) => <div className="pick-language">
  <p className="small" id="to-learn">{t("যে ভাষা শিখব", "I want to learn")}</p>
  <div className="tabs" role="group" aria-labelledby="to-learn">{(Object.keys(LANGUAGES) as Language[]).map((l) =>
    <button key={l} lang={l} aria-label={`${LANGUAGES[l].name}, ${LANGUAGES[l].en}`} aria-pressed={language === l} onClick={() => onPick(l)}>{LANGUAGES[l].name}</button>)}</div>
</div>;
