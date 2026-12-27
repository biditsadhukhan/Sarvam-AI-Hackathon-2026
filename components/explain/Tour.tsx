"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { hero } from "@/lib/explain/hero";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { TOPICS } from "@/lib/guide/topics";
import { ABC } from "@/lib/letters";
import type { Text } from "@/lib/messages";
import { surprises } from "@/lib/mirror/loans";
import { due } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { GamePicture } from "../game/GamePicture";
import { MicIcon, openGuide } from "../guide/Guide";
import { HowTo } from "../HowTo";
import { Listener } from "../Listener";
import { hasPicture, Picture } from "../Picture";
import { homeOf, part, person, PERSONS, type Place } from "../places";
import { useDeck } from "../practice/useDeck";
import { Fading, Prescription } from "../Sketch";
import { Top } from "../Top";
import { useAlso } from "../useAlso";
import { choose, useSettings } from "../useSettings";

const STEPS: readonly (readonly [Text, Text])[] = [
  ["Say it", "Explain it out loud, as you normally would."],
  ["See it", "Words that may be hard for them are marked in orange."],
  ["Answer them", "The app asks you questions, like your listener would. Answer with the easier words, marked in green."],
  ["Remember it", "Practise the easier words, until they are the first ones you think of."],
];
const EACH_MS = 4500;

/** The way through the app, played once when it comes into view. A tap on a step shows that one and stops the rest. */
function Demo() {
  const { language, t, num } = useSettings(), tag = LANGUAGES[language].tag, words = hero(language);
  const [at, setAt] = useState(0), [playing, setPlaying] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const eye = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setPlaying(true); eye.disconnect(); } }, { threshold: .5 });
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => { if (at < STEPS.length - 1) setAt(at + 1); else setPlaying(false); }, EACH_MS);
    return () => clearTimeout(timer);
  }, [playing, at]);
  const easy = at === 2;
  return <div className="demo hue-teal" ref={box}>
    <ol>{STEPS.map(([name, about], i) => <li key={name}><button aria-current={i === at ? "step" : undefined} data-playing={(playing && i === at) || undefined} onClick={() => { setPlaying(false); setAt(i); }}>
      <b aria-hidden="true">{num(i + 1)}</b><span><strong>{t(name)}</strong>{t(about)}</span></button></li>)}</ol>
    <div className="demo-stage" aria-hidden="true">{at === 3 ? <Fading /> : <>
      <Listener of="patient" mood={(["listening", "puzzled", "glad"] as const)[at]} />
      <blockquote className={easy ? "easy" : undefined}><small>{t(easy ? "Say this instead" : "You said")}</small>
        <p lang={tag}>{words.map((w, i) => <span key={i}>{w.to && at ? <mark key={at}>{easy ? w.to : w.text}</mark> : w.text} </span>)}</p></blockquote></>}</div></div>;
}

/** What each part looks like. The words and pictures are in the language being learned. */
function Look({ of }: { of: Place }) {
  const { language } = useSettings(), tag = LANGUAGES[language].tag, starters = ABC[language].starters.flatMap((s) => { const word = s.words.find(hasPicture); return word ? [{ letter: s.letter, word }] : []; });
  if (of === "health") return <Prescription />;
  if (of === "challenge") return <Listener of="grandmother" mood="glad" />;
  if (of === "words") return <Fading />;
  if (of === "mirror") return <ul className="pairs" lang={tag}>{surprises(language).slice(0, 3).map((l) => <li key={l.text}><mark>{l.text}</mark><svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6" /></svg><mark className="easy">{l.native.text}</mark></li>)}</ul>;
  if (of === "letters") return <div className="blocks" lang={tag}>{starters.slice(0, 3).map((s) => <span key={s.letter}><b>{s.letter}</b><Picture word={s.word} /></span>)}</div>;
  if (of === "stories") return <div className="blocks">{starters.slice(-2).map((s) => <span key={s.letter}><Picture word={s.word} /></span>)}</div>;
  return <div className="blocks"><span><GamePicture id={of === "games" ? "chair" : "phone"} label="" /></span></div>;
}

/** The first page: what the app does, who it is for, and every part with a picture and a way in. Choosing a person leads to the screen where you start. */
export function Tour() {
  const { language, t, num } = useSettings(), [deck] = useDeck(), again = deck ? due(deck, language, today()).length : 0, also = useAlso();
  const tile = (p: Place): ReactNode => <article key={p} className={`tile-${p} hue-${part(p).hue}`}>
    <div><h3>{t(part(p).title)}</h3><p>{t(part(p).about)}</p>
      <div className="tile-do"><a className="main link" href={part(p).href} aria-label={`${t("Open")}: ${t(part(p).title)}`}>{t("Open")}</a><HowTo of={p} /></div></div>
    <div className="look" aria-hidden="true"><Look of={p} /></div></article>;
  return <main className="scene on-tour">
    <Top />
    <section className="opening">
      <h1>{t("Explain things in simple words")}</h1>
      <p className="lead">{t("Speak in your own language. The app shows which of your words are hard to understand, and gives you easier ones.")}</p>
      <div className="opening-do"><a className="wide link" href="#how">{t("See how it works")}</a>{again > 0 && <a className="wide link" href={part("words").href}>{t("Words to say today")}: {num(again)}</a>}</div>
      <h2>{t("What do you want to do?")}</h2>
      <nav className="lineup" aria-label={t("What do you want to do?")}>{PERSONS.map((p) => <a key={p} className={`hue-${person(p).hue}`} href={homeOf(p)}><Listener of={p} mood="glad" /><p><b>{t(person(p).does)}</b><span>{t(person(p).about)}</span></p></a>)}</nav>
    </section>
    <section id="how"><h2>{t("How it works")}</h2><Demo /></section>
    <section><h2>{t("What you can do here")}</h2><div className="bento">{PERSONS.flatMap(also).map(tile)}</div></section>
    <section><h2>{t("Good to know")}</h2>
      <div className="facts">{(["privacy", "board", "trust"] as const).map((id) => <div key={id}><h3>{t(TOPICS[id].title)}</h3><p>{t(TOPICS[id].body)}</p></div>)}
        <div className="tongues"><h3>{t("In ten Indian languages")}</h3><p className="names">{LANGUAGE_LIST.map((l) => <span key={l} lang={LANGUAGES[l].tag}>{LANGUAGES[l].name}</span>)}</p><button className="text" onClick={choose}>{t("Changing the language")}</button></div></div></section>
    <section className="closing"><h2>{t("Not sure where to start? Just ask.")}</h2>
      <p>{t("The voice guide understands ten Indian languages and English, and answers in the one you speak.")}</p>
      <button className="main" onClick={openGuide}><span className="with-mic"><MicIcon />{t("Ask the voice guide")}</span></button></section>
  </main>;
}
