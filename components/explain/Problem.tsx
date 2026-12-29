"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { LESSONS, nod } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { learned, result } from "@/lib/practice/deck";
import { ROUNDS } from "@/lib/quick";
import { Listener } from "../Listener";
import { lessonOf, lessonsOf, need, NeedIcon, needs, part, person, PersonIcon, PlaceIcon, Tick, type Need, type NeedId } from "../places";
import { useDeck } from "../practice/useDeck";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { useShown } from "../useShown";
import { Helpline } from "../agent/Helpline";
import { Feelings } from "./Feelings";
import { learnedIn, nextLesson } from "./Lesson";
import { Stage } from "./Stage";

/** The page of one of the six problems: what goes wrong, what you learn, the lessons, and the other things to do about it. Nothing here belongs to another problem. */
export function Problem({ id }: { id: NeedId }) {
  const { language, t, num } = useSettings(), [deck] = useDeck(), shown = useShown(), x = need(id), lessons = lessonsOf(x), done = learnedIn(deck, language, x.of), next = nextLesson(deck, language, x.of);
  // She says yes with a smile. A moment later her face says something else.
  const [mood, setMood] = useState<"glad" | "puzzled">("glad"), falls = x.of !== "child";
  useEffect(() => { if (!falls) return; const timer = setTimeout(() => setMood("puzzled"), 2200); return () => clearTimeout(timer); }, [falls]);
  const begun = !!deck?.took.some((r) => r.language === language && r.listener === x.of), talks = lessons.length > 0, scene = ROUNDS.find((r) => r.who === x.of);
  return <main className={`scene on-problem hue-${x.hue}`}>
    <Top problem={id} />
    <section className="one">
      <div><p className="tag"><span>{t("Problem {n} of {all}", { n: num(needs.indexOf(x) + 1), all: num(needs.length) })}</span></p>
        <h1>{t(x.title)}</h1>
        <p className="lead">{t(x.problem)}</p>
        <p className="skill"><small>{t("What you learn")}</small>{t(x.skill)}</p>
        <p className="one-do">{next >= 0 && <a className="main link" href={lessonOf(LESSONS[next])}>{t(begun ? "Next lesson" : "Start the first lesson")}</a>}
        {talks && <a className="wide link" href={`${part("agent").href}#${x.of}`}>{t(part("agent").title)}</a>}</p>
        {id === "grandmother" && <Helpline />}</div>
      {scene ? <figure className="cinema"><Stage who={scene.who} good={false} step={scene.caller ? 0 : 1} /></figure> : <figure aria-hidden="true">{talks && <blockquote><small>{t("What they said")}</small><p lang={LANGUAGES[language].tag}>{nod(language, x.of)}</p></blockquote>}<Listener of={x.of} mood={mood} nods={talks} /></figure>}
    </section>
    {talks && <section className="part-of"><h2>{t("Choose a lesson")}</h2>
      {done > 0 && <div className="so-far"><i style={{ "--part": done / lessons.length } as CSSProperties} /><span>{t("Learned: {n} of {all}", { n: num(done), all: num(lessons.length) })}</span></div>}
      <ol className="course">{lessons.map((l, i) => { const took = deck ? result(deck, language, l.listener, l.topic.id) : undefined, ok = learned(took); return <li key={l.topic.id}><a href={lessonOf(l)} data-done={ok || undefined}>
        <b aria-hidden="true">{ok ? <Tick /> : num(i + 1)}</b><span>{t(l.topic.title)}{took && <small>{ok ? t("Learned") : t("They understood {n} of {all}", { n: num(took.best), all: num(took.of) })}</small>}</span></a></li>; })}</ol></section>}
    <section className="part-of"><h2>{t(talks ? "More you can do here" : "What you can do here")}</h2>
      <div className="cards">{shown(x.parts).map((p) => <a key={p} className={`hue-${part(p).hue}`} href={part(p).href}><PlaceIcon of={p} /><b>{t(part(p).title)}</b><span>{t(part(p).about)}</span></a>)}
        {x.free && <a className={`hue-${person(x.free.to).hue}`} href={`/${x.id}/${x.free.slug}`}><PersonIcon of={x.free.to} /><b>{t(x.free.title)}</b><span>{t(x.free.about)}</span></a>}</div></section>
    {id === "child" && <Feelings scene="did" />}
    <Around id={id} />
  </main>;
}

/** From one problem to the ones beside it, or back to all six. */
export function Around({ id }: { id: NeedId }) {
  const { t, num } = useSettings(), at = needs.indexOf(need(id));
  const to = (x: Need | undefined, label: string, way: "prev" | "next") => (x ? <a className={`hue-${x.hue} is-${way}`} rel={way} href={`/${x.id}`}><NeedIcon of={x} /><span><small>{label}</small><b>{num(needs.indexOf(x) + 1)}. {t(x.title)}</b></span></a> : <span />);
  return <nav className="around" aria-label={t("All six problems")}>{to(needs[at - 1], t("Previous problem"), "prev")}<a className="text link" href="/#problems">{t("All six problems")}</a>{to(needs[at + 1], t("Next problem"), "next")}</nav>;
}
