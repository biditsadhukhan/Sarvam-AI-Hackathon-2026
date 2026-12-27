"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";
import { LANGUAGE_LIST, LANGUAGES, nameIn, type Language, type Screens } from "@/lib/game/languages";
import { fill, loadMessages, type Messages, type T } from "@/lib/messages";
import { begin, choose, keep, pick, useSaved, useSettings } from "./useSettings";

const Ready = createContext<Language[]>([]);
/** The languages whose words and games are ready to use. */
export const useReady = () => useContext(Ready);

/** Pages mount once the browser's settings are read. Nobody is asked anything first: the languages can be changed at any time. */
export function FirstRun({ ready, children }: { ready: Language[]; children: ReactNode }) {
  const saved = useSaved();
  useEffect(() => { begin(); }, []);
  const choosing = saved?.choosing, was = useRef(false);
  useEffect(() => { if (was.current && !choosing) window.scrollTo(0, 0); was.current = !!choosing; }, [choosing]); // back at the top of the page, not where the button for the languages was
  if (!saved) return <main className="scene" aria-busy="true" />;
  return <Ready value={ready}>{saved.choosing ? <Choose was={saved} /> : children}</Ready>;
}

/** Both languages on one page. */
function Choose({ was }: { was: { screens: Screens; language: Language; messages: Messages } }) {
  const [language, setLanguage] = useState(was.language), [screens, setScreens] = useState(was.screens), [messages, setMessages] = useState(was.messages);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), latest = useRef(was.screens);
  useEffect(() => { window.scrollTo(0, 0); title.current?.focus(); }, []);

  const t: T = (text, parts) => fill(messages[text] ?? text, { language: nameIn(screens, language), ...parts });
  /** The page itself changes to the language picked, so it is plain what the choice does. */
  async function show(next: Screens) {
    latest.current = next; setProblem(false); setBusy(true);
    try { const m = await loadMessages(next); if (latest.current === next) { setMessages(m); setScreens(next); } }
    catch { if (latest.current === next) setProblem(true); }
    if (latest.current === next) setBusy(false);
  }
  async function done() {
    setBusy(true); setProblem(false);
    try { await pick(language, screens); } catch { setProblem(true); setBusy(false); }
  }
  return <main className="scene on-choose" lang={screens === "en" ? "en" : LANGUAGES[screens].tag}>
    <header><button className="back" onClick={keep} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <p className="brand">{APP_NAME}</p></header>
    <h1 ref={title} tabIndex={-1}>{t("What would you like to learn?")}</h1>
    <div className="languages">{LANGUAGE_LIST.map((l) => <button key={l} aria-pressed={language === l} onClick={() => setLanguage(l)}>
      <b lang={LANGUAGES[l].tag}>{LANGUAGES[l].name}</b><small>{nameIn(screens, l)}</small></button>)}</div>
    <h2>{t("Which language should the app use?")}</h2>
    <p className="lead">{t("Buttons and instructions will be in this language.")}</p>
    <div className="languages and-english">{(["en", ...LANGUAGE_LIST] as Screens[]).map((l) => <button key={l} aria-pressed={screens === l} onClick={() => show(l)}>
      <b lang={l === "en" ? "en" : LANGUAGES[l].tag}>{l === "en" ? "English" : LANGUAGES[l].name}</b>{l !== "en" && <small>{LANGUAGES[l].en}</small>}</button>)}</div>
    <div role="alert">{problem && <p className="problem">{t("No connection.")}</p>}</div>
    <button className="main stay" disabled={busy} onClick={done}>{t("Done")}</button>
  </main>;
}

/** Opens the page with both languages. It shows the language being learned, in its own script. */
export function Languages() {
  const { language, t } = useSettings();
  return <button className="switch" onClick={choose} aria-label={t("Change languages. Learning {language}.")}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z" /></svg>
    <span lang={LANGUAGES[language].tag}>{LANGUAGES[language].name}</span></button>;
}
