"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { APP_NAME } from "@/lib/brand";
import { hero } from "@/lib/explain/hero";
import { LANGUAGES } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import { Listener } from "../Listener";
import { Fading } from "../Sketch";
import { Top } from "../Top";
import { useSettings } from "../useSettings";

const STEPS: readonly (readonly [Text, Text])[] = [
  ["Say it", "Explain it out loud, as you normally would."],
  ["See it", "Words that may be hard for them are marked in orange."],
  ["Answer them", "They nod first. Ask what they understood, and answer their questions with easier words."],
  ["Remember it", "Practise the easier words, until they are the first ones you think of."],
];
const EACH_MS = 4500;

/** The way through a lesson, with papers for an office as its example, played once when it comes into view. A tap on a step shows that one and stops the rest. */
function Demo() {
  const { language, t, num } = useSettings(), tag = LANGUAGES[language].tag, words = hero(language, "office");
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
  return <div className="demo hue-pink" ref={box}>
    <ol>{STEPS.map(([name, about], i) => <li key={name}><button aria-current={i === at ? "step" : undefined} data-playing={(playing && i === at) || undefined} onClick={() => { setPlaying(false); setAt(i); }}>
      <b aria-hidden="true">{num(i + 1)}</b><span><strong>{t(name)}</strong>{t(about)}</span></button></li>)}</ol>
    <div className="demo-stage" aria-hidden="true">{at === 3 ? <Fading /> : <>
      <Listener of="grandmother" mood={(["listening", "puzzled", "glad"] as const)[at]} />
      <blockquote className={easy ? "easy" : undefined}><small>{t(easy ? "Say this instead" : "You said")}</small>
        <p lang={tag}>{words.map((w, i) => <span key={i}>{w.to && at ? <mark key={at}>{easy ? w.to : w.text}</mark> : w.text} </span>)}</p></blockquote></>}</div></div>;
}

/** Both figures stand in the summaries of the two studies on PubMed (88% and 20%). `of`: how many of ten to colour in. */
const FACTS: readonly { of: number; hue: string; asks: Text; who: Text; text: Text; but: Text; from: Text; href: string; icon: React.ReactNode }[] = [
  { of: 9, hue: "teal", asks: "Out of 10 young doctors, how many said: “We use simple words”?", who: "The one who speaks does not notice it", text: "About 9 out of 10 young doctors said: “We use simple words.”", but: "But with a patient, they used about two medical words every minute.", from: "Study with 82 doctors, USA, 2013", href: "https://pubmed.ncbi.nlm.nih.gov/23577746/",
    icon: <><circle cx="12" cy="7.5" r="4.5" /><path d="M3 22c0-5 4-8 9-8s9 3 9 8z" /></> },
  { of: 2, hue: "purple", asks: "Out of 10 times that patients had not fully understood, how many times did they notice it?", who: "The one who listens does not notice it either", text: "Out of 10 times that patients had not fully understood, they noticed it only about 2 times.", but: "The other times, they thought that they had understood.", from: "Study with 140 people, USA, 2009", href: "https://pubmed.ncbi.nlm.nih.gov/18619710/",
    icon: <path d="M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 4.5V17H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" /> },
];
/** A fact to guess first: ten people to tap, like the stars of a rating. Then the real number fills in, and with it what was found. */
function Fact({ f }: { f: (typeof FACTS)[number] }) {
  const { t, num } = useSettings(), [guess, setGuess] = useState(0);
  return <div className={`fact hue-${f.hue}`} data-told={guess > 0}>
    <h3 id={`fact-${f.of}`}>{t(f.asks)}</h3>
    <div className="ten" role="group" aria-labelledby={`fact-${f.of}`}>{Array.from({ length: 10 }, (_, i) => <button key={i} type="button" disabled={guess > 0} aria-label={num(i + 1)} className={guess && i < f.of ? "on" : ""} data-guess={i + 1 === guess || undefined} style={{ "--i": i } as CSSProperties} onClick={() => setGuess(i + 1)}><svg viewBox="0 0 24 24" aria-hidden="true">{f.icon}</svg></button>)}</div>
    <p className="hint-line">{guess ? t("Your guess: {n}", { n: num(guess) }) : t("Tap your guess.")}</p>
    <div className="fact-found" aria-live="polite">{guess > 0 && <div><p className="who">{t(f.who)}</p><p className="says">{t(f.text)}</p><p>{t(f.but)}</p><a href={f.href} target="_blank" rel="noreferrer">{t(f.from)}</a></div>}</div></div>;
}
/** What sets the app apart, as the question that each kind of tool answers. */
const OTHERS: readonly (readonly [Text, Text])[] = [["A speaking coach", "How do I sound?"], ["A translator", "How do I say it in another language?"], ["A study app", "Do I know it?"]];

/** What lies behind the first page: how a lesson goes, two facts to guess, and what sets the app apart. */
export function How() {
  const { t } = useSettings();
  return <main className="scene on-tour on-how">
    <Top />
    <section id="how"><h1>{t("How a lesson goes")}</h1>
      <p className="lead">{t("You feel you explained it. They feel they understood. But there is often a gap between the two, even in the same language. {app} helps you see that gap and close it, in your own language.", { app: APP_NAME })}</p><Demo />
      <a className="main link" href="/#problems">{t("See the six problems")}</a></section>
    <section id="facts"><h2>{t("Did you know?")}</h2>
      <p className="lead">{t("When someone does not understand, often nobody notices it. Two studies with doctors and patients show this.")}</p>
      <div className="known">{FACTS.map((f) => <Fact key={f.of} f={f} />)}</div>
      <p className="so">{t("So in every lesson here, you do not stop at a nod. You ask what they understood.")}</p></section>
    <section id="different"><h2>{t("What is different here")}</h2>
      <div className="asks"><dl>{OTHERS.map(([who, asks]) => <div key={who}><dt>{t(who)}</dt><dd>{t(asks)}</dd></div>)}<div className="ours"><dt>{APP_NAME}</dt><dd>{t("Did they understand me?")}</dd></div></dl>
        <ul>{(["It listens for one person. A word can be easy for a customer and hard for your grandmother.", "It gives you an everyday word in the same language, not a translation.", "It brings back the hard words you used yourself, until the easy ones come first."] as const).map((x) => <li key={x}>{t(x)}</li>)}</ul></div></section>
  </main>;
}
