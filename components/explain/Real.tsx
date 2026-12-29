"use client";
import { useEffect, useState } from "react";
import { toldLink, type Told } from "@/lib/explain/link";
import { LANGUAGES } from "@/lib/game/languages";
import { useSettings } from "../useSettings";
import { inTheirs, Ways } from "../agent/Ways";

/** The AI only plays the listener. This sends the same message to a real one, who says back what they understood. */
export function Real(told: Told) {
  const { t } = useSettings(), { language } = told, [text, setText] = useState<string | null>(null), [open, setOpen] = useState(false);
  useEffect(() => { let live = true; inTheirs(language, "I explained something. Did I say it clearly? Listen, and tell me what you understood:").then((x) => { if (live) setText(x); }); return () => { live = false; }; }, [language]);
  return <section className="real"><h2>{t("Ask a real person")}</h2>
    <p>{t("Send it to someone you know. They hear your message and say back what they understood. Their answer comes to you as a link.")}</p>
    {!open || text === null ? <button className="wide" disabled={text === null} onClick={() => setOpen(true)}>{t("Send it to someone")}</button> : <>
      <p className="small">{t("This is what they will hear:")}</p><blockquote lang={LANGUAGES[language].tag}>{told.text}</blockquote>
      <Ways text={text} subject={t(told.topic.title)} link={toldLink(told)} near t={t} />
      <p className="small">{t("The link holds your message, and anyone who has the link can hear it. Leave out names and anything private.")}</p></>}</section>;
}
