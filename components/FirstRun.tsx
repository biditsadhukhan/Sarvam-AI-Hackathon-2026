"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { APP_NAME } from "@/lib/brand";
import { LANGUAGE_LIST, LANGUAGES, nameIn, type Language, type Screens } from "@/lib/game/languages";
import { fill, loadMessages, type Messages, type T } from "@/lib/messages";
import { begin, choose, keep, pick, useSaved, useSettings } from "./useSettings";

/** Asks which language to learn and which one the app should speak, before the first page. Pages mount once both are known. */
export function FirstRun({ children }: { children: ReactNode }) {
  const saved = useSaved();
  useEffect(() => { begin(); }, []);
  if (!saved) return <main className="scene" aria-busy="true" />;
  return saved.choosing ? <Choose first={saved.first} was={saved} /> : children;
}

function Choose({ first, was }: { first: boolean; was: { screens: Screens; language: Language; messages: Messages } }) {
  const [language, setLanguage] = useState<Language | null>(first ? null : was.language);
  const [asked, setAsked] = useState<"learn" | "screens">("learn");
  const [screens, setScreens] = useState<Screens>(was.screens);
  const [messages, setMessages] = useState<Messages>(was.messages);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(false);
  const title = useRef<HTMLHeadingElement>(null), latest = useRef<Screens>(was.screens);
  useEffect(() => { window.scrollTo(0, 0); title.current?.focus(); }, [asked]);

  const t: T = (text, parts) => fill(messages[text] ?? text, { language: language ? nameIn(screens, language) : "", ...parts });
  /** The question itself changes to the language picked, so it is plain what the choice does. */
  async function show(next: Screens) {
    latest.current = next; setProblem(false); setBusy(true);
    try { const m = await loadMessages(next); if (latest.current === next) { setMessages(m); setScreens(next); } }
    catch { if (latest.current === next) setProblem(true); }
    if (latest.current === next) setBusy(false);
  }
  async function done() {
    setBusy(true); setProblem(false);
    try { await pick(language!, screens); } catch { setProblem(true); setBusy(false); }
  }
  const back = asked === "screens" ? () => setAsked("learn") : first ? null : keep;
  return <main className="scene on-choose" lang={screens === "en" ? "en" : LANGUAGES[screens].tag}>
    <header>{back && <button className="back" onClick={back} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
      <p className="brand">{APP_NAME}</p><span className="count" aria-hidden="true">{asked === "learn" ? "1" : "2"}/2</span></header>
    {asked === "learn" ? <>
      <h1 ref={title} tabIndex={-1}>{t("What would you like to learn?")}</h1>
      <p className="lead">{t("Pick a language. You can change it later.")}</p>
      <div className="languages">{LANGUAGE_LIST.map((l) => <button key={l} aria-pressed={language === l} onClick={() => { setLanguage(l); setAsked("screens"); }}>
        <b lang={LANGUAGES[l].tag}>{LANGUAGES[l].name}</b><small>{nameIn(screens, l)}</small></button>)}</div>
    </> : <>
      <h1 ref={title} tabIndex={-1}>{t("Which language should the app use?")}</h1>
      <p className="lead">{t("Buttons and instructions will be in this language.")}</p>
      <div className="languages">{(["en", ...LANGUAGE_LIST] as Screens[]).map((l) => <button key={l} aria-pressed={screens === l} onClick={() => show(l)}>
        <b lang={l === "en" ? "en" : LANGUAGES[l].tag}>{l === "en" ? "English" : LANGUAGES[l].name}</b>{l !== "en" && <small>{LANGUAGES[l].en}</small>}</button>)}</div>
      <div role="alert">{problem && <p className="problem">{t("No connection.")}</p>}</div>
      <button className="go" disabled={busy} onClick={done}>{t("Start learning {language}")}</button>
    </>}
  </main>;
}

/** Opens the two questions again. It shows the language being learned, in its own script. */
export function Languages() {
  const { language, t } = useSettings();
  return <button className="switch" onClick={choose} aria-label={t("Change languages. Learning {language}.")}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z" /></svg>
    <span lang={LANGUAGES[language].tag}>{LANGUAGES[language].name}</span></button>;
}
