"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { say } from "@/lib/audio";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { surprises, type Origin } from "@/lib/mirror/loans";
import { Powered } from "../Powered";
import { Top } from "../Top";
import { pick, useSettings } from "../useSettings";
import { Verse } from "./Verse";

/** The first thing anyone sees: the question, an example of the answer in their language, and one button. */
export function Landing({ from, alert, agreed, onTalk, onUpload, onSample, onForget, onTrouble }: { from: Record<Origin, string>; alert: ReactNode; agreed: boolean; onTalk: () => void; onUpload: () => void; onSample: () => void; onForget: () => void; onTrouble: (e: unknown) => void }) {
  const { screens, language, t, num } = useSettings();
  const tag = LANGUAGES[language].tag;
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => { // on a phone the strip is wider than the screen
    const box = strip.current!, own = box.querySelector<HTMLElement>("[aria-pressed=true]")!;
    box.scrollLeft = own.offsetLeft - box.offsetLeft - (box.clientWidth - own.offsetWidth) / 2;
  }, [language]);
  return <main className="scene on-landing">
    <Top at="mirror" />
    <section className="first">
      <h1>{t("How much of your {language} is {language}?")}</h1>
      <Verse key={language} language={language} from={from} t={t} num={num} />
      <div className="act">
        <div className="tongues" ref={strip} role="group" aria-label={t("The language you speak")}>{LANGUAGE_LIST.map((l) =>
          <button key={l} lang={LANGUAGES[l].tag} aria-pressed={l === language} aria-label={`${LANGUAGES[l].name}, ${LANGUAGES[l].en}`} onClick={() => { pick(l, screens).catch(() => {}); }}>{LANGUAGES[l].name}</button>)}</div>
        {alert}
        <div className="doors"><button className="main" onClick={onTalk}>{t("Start talking")}</button>
          <button className="text" onClick={onUpload}>{t("Upload a voice note")}</button>
          <button className="text" onClick={onSample}>{t("Try an example")}</button></div>
        <p className="small">{t("Talk for half a minute. See which words you borrowed, and from where.")}</p>
        <Powered />
        {agreed && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={onForget}>{t("Undo my agreement")}</button></p>}
      </div>
    </section>
    <nav className="cards" aria-label={t("What else you can do")}>
      <a className="is-challenge" href="/challenge"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h20v12a10 10 0 0 1-20 0zM14 10H6c0 8 3 11 8 11M34 10h8c0 8-3 11-8 11M24 28v8M15 42h18M18 42c0-4 2-6 6-6s6 2 6 6" /></svg><b>{t("The grandmother challenge")}</b><span>{t("Half a minute, only {language}. Can you do it?")}</span></a>
      <a className="is-health" href="/health"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 5h20l8 8v30H10zM30 5v8h8M24 19v12M18 25h12M17 37h14" /></svg><b>{t("Explain a prescription")}</b><span>{t("For health workers. A voice explains the medicines and checks that the patient understood.")}</span></a>
      <a className="is-explain" href="/explain"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 8h28v20H17l-8 7v-7H5zM37 17h6v18h-4v6l-7-6H21M12 15h14M12 21h9" /></svg><b>{t("Will they understand you?")}</b><span>{t("See which words your listener may miss, then say it again.")}</span></a>
      <a className="is-letters" href="/letters"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12c-5-4-11-5-19-5v30c8 0 14 1 19 5 5-4 11-5 19-5V7c-8 0-14 1-19 5zM24 12v30M11 16c3 0 5 .5 8 2M11 24c3 0 5 .5 8 2" /></svg><b>{t("Letters")} · {t("Story time")}</b><span>{t("One {language} letter a day, from what your child did today.")}</span></a>
    </nav>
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
