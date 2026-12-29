"use client";
import { useEffect } from "react";
import { APP_MOTTO, APP_NAME } from "@/lib/brand";
import { LESSONS } from "@/lib/explain/topics";
import { due } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { lessonOf, lessonsOf, NeedIcon, needs, part } from "../places";
import { Powered } from "../Powered";
import { useDeck } from "../practice/useDeck";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { Handover } from "../agent/Handover";
import { Feelings } from "./Feelings";
import { learnedIn, nextLesson } from "./Lesson";
import { Quick } from "./Quick";

/** The first page: one moment to play through, the six places where it happens, each with a page of its own, and what the voice adds to the words. How a lesson goes, and why, is on a page of its own (How.tsx). */
export function Tour() {
  const { language, t, num } = useSettings(), [deck] = useDeck(), again = deck ? due(deck, language, today()).length : 0;
  // Whoever has begun goes on with the same problem, and only then to the next one.
  const last = deck?.took.findLast((x) => x.language === language)?.listener, same = last ? nextLesson(deck, language, last) : -1, next = same < 0 ? nextLesson(deck, language) : same;
  const to = next < 0 ? "#problems" : lessonOf(LESSONS[next]), go = t(next < 0 ? "All six problems" : last ? "Next lesson" : "Start the first lesson");
  useEffect(() => { if (location.hash) document.getElementById(location.hash.slice(1).replace("lessons", "problems"))?.scrollIntoView(); }, []); // the page is drawn after the browser looked for it, and the lessons used to be here
  return <main className="scene on-tour">
    <Top />
    <section className="opening">
      <div className="say"><Powered />
        <p className="motto">{t(APP_MOTTO)}</p>
        <h1>{t("She said “yes”. Now see what she does.")}</h1></div>
      <Quick key={language} go={<a className="main link" href={to}>{go}</a>} />
      <div className="more"><p className="lead">{t("With {app}, you practise first. Explain it out loud in your own language, see what they understood, and say it again in words they know.", { app: APP_NAME })}</p>
        <div className="opening-do"><a className="main link" href={to}>{go}</a>
          {again > 0 ? <a className="wide link" href={part("words").href}>{t("Words to say today")}: {num(again)}</a> : <a className="wide link" href="/how">{t("How a lesson goes")}</a>}</div></div>
    </section>
    <Handover />
    <section id="problems"><h2>{t("Six problems, one gap")}</h2>
      <p className="lead">{t("What one person means and what the other understands are not the same.")}</p>
      <div className="needs">{needs.map((x, i) => { const done = learnedIn(deck, language, x.of); return <a key={x.id} className={`hue-${x.hue}`} href={`/${x.id}`}>
        <NeedIcon of={x} /><h3><b aria-hidden="true">{num(i + 1)}</b>{t(x.title)}</h3>
        <p>{t(x.problem)}</p>
        <span className="need-do">{done > 0 && <small>{t("Learned: {n} of {all}", { n: num(done), all: num(lessonsOf(x).length) })}</small>}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span></a>; })}</div></section>
    <Feelings scene="came" />
  </main>;
}
