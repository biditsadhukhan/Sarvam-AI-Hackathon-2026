"use client";
import type { ReactNode } from "react";
import { hero } from "@/lib/explain/hero";
import { LESSONS, topicsFor } from "@/lib/explain/topics";
import type { Language } from "@/lib/game/languages";
import { learned, result, type Deck } from "@/lib/practice/deck";
import { Example } from "../Example";
import { MicIcon } from "../guide/Guide";
import { Listener } from "../Listener";
import { need, person, type NeedId } from "../places";
import { useDeck } from "../practice/useDeck";
import { Top } from "../Top";
import { useSettings } from "../useSettings";

/** The lesson to do now: the first one after `from` that is not learned, starting again at the top. With `who`, only of the lessons for them. -1 when all are learned. */
export function nextLesson(deck: Deck | null, language: Language, who?: string, from = -1): number {
  const left = LESSONS.map((_, i) => i).filter((i) => i !== from && (!who || LESSONS[i].listener === who) && !learned(deck ? result(deck, language, LESSONS[i].listener, LESSONS[i].topic.id) : undefined));
  return left.find((i) => i > from) ?? left[0] ?? -1;
}
export const learnedIn = (deck: Deck | null, language: Language, who: string) => (deck ? LESSONS.filter((l) => l.listener === who && learned(result(deck, language, l.listener, l.topic.id))).length : 0);

export const Tick = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.500 4.500L19 7" /></svg>;

type Doors = { problem: NeedId; alert: ReactNode; agreed: boolean; onTalk: () => void; onWrite: () => void; onSample?: () => void; onForget: () => void };
/** The ways to begin: out loud, with an example, or in writing. */
function Begin({ alert, agreed, onTalk, onWrite, onSample, onForget }: Omit<Doors, "problem">) {
  const { t } = useSettings();
  return <div className="act">{alert}
    <div className="doors"><button className="main" onClick={onTalk}><span className="with-mic"><MicIcon />{t("Start talking")}</span></button>
      {onSample && <button className="wide" onClick={onSample}>{t("Try an example")}</button>}
      <button className="wide" onClick={onWrite}>{t("Write it instead")}</button></div>
    {agreed && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={onForget}>{t("Undo my agreement")}</button></p>}</div>;
}

/** The start of a lesson: who listens, what has to come across, and one button. */
export function Lesson({ at, problem, ...doors }: Doors & { at: number }) {
  const { language, t, num } = useSettings(), [deck] = useDeck(), { listener, topic } = LESSONS[at], { hue, does } = person(listener), took = deck ? result(deck, language, listener, topic.id) : undefined, all = topicsFor(listener);
  return <main className="scene on-landing on-explain on-who on-lesson">
    <Top problem={problem} here={t(topic.title)} />
    <section className="first">
      <div className={`told-to hue-${hue}`}>
        <p className="tag"><span>{t("Lesson {n} of {all}", { n: num(all.indexOf(topic) + 1), all: num(all.length) })}</span></p>
        <h1>{t(topic.title)}</h1>
        <p className="for">{t(does!)}</p>
        <p className="lead">{t("They will nod. Find out whether they understood.")}</p>
        <Listener of={listener} mood="listening" /></div>
      <div className="choosing">
        <div className="ask"><h2>{t("What they should know afterwards")}</h2>
          <ul className="aims">{topic.points.map((p, i) => <li key={p}><b aria-hidden="true">{num(i + 1)}</b>{t(p)}</li>)}</ul>
          <p className="small">{t("Say it in your own words. Half a minute is enough.")}</p>
          {took && <p className="so-far"><span>{t("First time")} <b>{num(took.first)}/{num(took.of)}</b></span><span>{t("Best")} <b>{num(took.best)}/{num(took.of)}</b></span></p>}</div>
        <Begin {...doors} /></div>
    </section></main>;
}

/** The same start for something that is not a lesson. */
export function Yours({ problem, ...doors }: Doors) {
  const { language, t } = useSettings(), { to, title, about } = need(problem).free!;
  return <main className="scene on-landing on-explain on-who">
    <Top problem={problem} here={t(title)} />
    <section className="first">
      <div className={`told-to hue-${person(to).hue}`}>
        <h1>{t(title)}</h1><p className="lead">{t(about)}</p>
        <Example words={hero(language)} of={to} label={t("Example: the hard words of a sentence turn into everyday ones")} /></div>
      <div className="choosing">
        <div className="ask"><h2>{t("Explain it the way you would to them.")}</h2><p>{t("Say it in your own words. Half a minute is enough.")}</p></div>
        <Begin {...doors} /></div>
    </section></main>;
}
