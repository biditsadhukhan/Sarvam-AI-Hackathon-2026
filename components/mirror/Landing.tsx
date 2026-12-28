"use client";
import { type ReactNode } from "react";
import { say } from "@/lib/audio";
import { LANGUAGES } from "@/lib/game/languages";
import { surprises, type Origin } from "@/lib/mirror/loans";
import { example, native } from "@/lib/mirror/speech";
import { Example } from "../Example";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { MicIcon } from "../guide/Guide";

/** The first screen of the mirror: the question, an example of the answer in their language, and one button. */
export function Landing({ from, alert, agreed, onTalk, onUpload, onSample, onForget, onTrouble }: { from: Record<Origin, string>; alert: ReactNode; agreed: boolean; onTalk: () => void; onUpload: () => void; onSample: () => void; onForget: () => void; onTrouble: (e: unknown) => void }) {
  const { language, t, num } = useSettings();
  const tag = LANGUAGES[language].tag;
  return <main className="scene on-landing">
    <Top at="mirror" />
    <section className="first">
      <h1>{t("How much of your {language} is {language}?")}</h1>
      <Example words={example(language).map((w) => ({ ...w, to: native(w, language) }))} of="me" borrowed label={t("Example: the borrowed words of a sentence turn into {language}")} />
      <div className="act">
        {alert}
        <div className="doors"><button className="main" onClick={onTalk}><span className="with-mic"><MicIcon />{t("Start talking")}</span></button>
          <button className="wide" onClick={onUpload}>{t("Upload a voice note")}</button>
          <button className="wide" onClick={onSample}>{t("Try an example")}</button></div>
        <p className="small">{t("Talk for half a minute. See which words you borrowed, and from where.")}</p>
        {agreed && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={onForget}>{t("Undo my agreement")}</button></p>}
      </div>
    </section>
    <section className="guess">
      <h2>{t("You may not know these are borrowed")}</h2>
      <ul>{surprises(language).map((l) => <li key={l.text}>
        <span lang={tag}>{l.text}</span><small>{from[l.from]}</small>
        <button lang={tag} onClick={() => say(l.native.text, language).catch(onTrouble)} aria-label={t("Hear {word}", { word: l.native.roman })}>{l.native.text}
          <svg className="ear-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="currentColor" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg></button></li>)}</ul>
      <p className="small">{t("Tap an older word to hear it. AI made this list, and it can be wrong.")}</p>
    </section>
  </main>;
}
