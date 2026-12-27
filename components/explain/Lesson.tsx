"use client";
import type { ReactNode } from "react";
import { COURSE, LESSONS, lessonAt, topicsFor } from "@/lib/explain/topics";
import type { Language } from "@/lib/game/languages";
import { learned, result, type Deck } from "@/lib/practice/deck";
import { MicIcon } from "../guide/Guide";
import { Listener } from "../Listener";
import { homeOf, lessonOf, person } from "../places";
import { useDeck } from "../practice/useDeck";
import { Top } from "../Top";
import { useSettings } from "../useSettings";

/** The lesson to do now: the first one after `from` that is not learned, starting again at the top. -1 when all are. */
export function nextLesson(deck: Deck | null, language: Language, from = -1): number {
  const left = LESSONS.map((_, i) => i).filter((i) => i !== from && !learned(deck ? result(deck, language, LESSONS[i].listener, LESSONS[i].topic.id) : undefined));
  return left.find((i) => i > from) ?? left[0] ?? -1;
}
export const learnedCount = (deck: Deck | null, language: Language) => (deck ? LESSONS.filter((l) => learned(result(deck, language, l.listener, l.topic.id))).length : 0);

export const Tick = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.500 4.500L19 7" /></svg>;

/** The whole course: who you explain it to, and the lessons under each, with what they understood so far. */
export function Course() {
  const { language, t, num } = useSettings(), [deck] = useDeck();
  return <div className="course">{COURSE.map(({ listener, title }) => <div key={listener} className={`hue-${person(listener).hue}`}>
    <div className="course-head"><Listener of={listener} mood="glad" /><h3>{t(title)}</h3></div>
    <ol>{topicsFor(listener).map((topic) => { const took = deck ? result(deck, language, listener, topic.id) : undefined, done = learned(took); return <li key={topic.id}><a href={lessonOf({ listener, topic })} data-done={done || undefined}>
      <b aria-hidden="true">{done ? <Tick /> : num(lessonAt(listener, topic.id) + 1)}</b><span>{t(topic.title)}{took && <small>{done ? t("Learned") : t("They understood {n} of {all}", { n: num(took.best), all: num(took.of) })}</small>}</span></a></li>; })}</ol></div>)}</div>;
}

/** The start of a lesson: who listens, what has to come across, and one button. */
export function Lesson({ at, alert, agreed, onTalk, onWrite, onSample, onForget }: { at: number; alert: ReactNode; agreed: boolean; onTalk: () => void; onWrite: () => void; onSample?: () => void; onForget: () => void }) {
  const { language, t, num } = useSettings(), [deck] = useDeck(), { listener, topic } = LESSONS[at], { hue, does } = person(listener), took = deck ? result(deck, language, listener, topic.id) : undefined;
  return <main className="scene on-landing on-explain on-who on-lesson">
    <Top />
    <section className="first">
      <div className={`told-to hue-${hue}`}>
        <p className="tag"><a href="/#lessons">{t("All lessons")}</a><span>{t("Lesson {n} of {all}", { n: num(at + 1), all: num(LESSONS.length) })}</span></p>
        <h1>{t(topic.title)}</h1>
        <p className="for">{t(does)}</p>
        <p className="lead">{t("They will nod. Find out whether they understood.")}</p>
        <Listener of={listener} mood="listening" /></div>
      <div className="choosing">
        <div className="ask"><h2>{t("What they should know afterwards")}</h2>
          <ul className="aims">{topic.points.map((p, i) => <li key={p}><b aria-hidden="true">{num(i + 1)}</b>{t(p)}</li>)}</ul>
          <p className="small">{t("Say it in your own words. Half a minute is enough.")}</p>
          {took && <p className="so-far"><span>{t("First time")} <b>{num(took.first)}/{num(took.of)}</b></span><span>{t("Best")} <b>{num(took.best)}/{num(took.of)}</b></span></p>}</div>
        <div className="act">{alert}
          <div className="doors"><button className="main" onClick={onTalk}><span className="with-mic"><MicIcon />{t("Start talking")}</span></button>
            {onSample && <button className="wide" onClick={onSample}>{t("Try an example")}</button>}
            <button className="wide" onClick={onWrite}>{t("Write it instead")}</button></div>
          {agreed && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={onForget}>{t("Undo my agreement")}</button></p>}
          <a className="text link" href={homeOf(listener)}>{t("Explain something of your own")}</a></div></div>
    </section></main>;
}
