"use client";
import { useState, type ReactNode } from "react";
import { hero } from "@/lib/explain/hero";
import { topicsFor } from "@/lib/explain/topics";
import type { Origin } from "@/lib/mirror/loans";
import { due } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { Listener, type Mood } from "../Listener";
import { Verse } from "../mirror/Verse";
import { isPlace, part, person, PERSONS, PersonIcon, type Person } from "../places";
import { useDeck } from "../practice/useDeck";
import { Tongues } from "../Tongues";
import { Top } from "../Top";
import { useAlso } from "../useAlso";
import { useSettings } from "../useSettings";

/** The first thing anyone sees. Who are you talking to, what do you want to do, and one button. */
export function Home({ who, about, alert, agreed, onWho, onAbout, onTalk, onWrite, onSample, onForget }: { who: Person; about: string; alert: ReactNode; agreed: boolean; onWho: (p: Person) => void; onAbout: (id: string) => void; onTalk: () => void; onWrite: () => void; onSample?: () => void; onForget: () => void }) {
  const { language, t, num } = useSettings(), [deck] = useDeck(), again = deck ? due(deck, language, today()).length : 0, also = useAlso(), [mood, setMood] = useState<Mood>("listening"), { listener } = person(who);
  const place = isPlace(about) ? part(about) : null, hard = t("hard word");
  const what = [...(listener ? topicsFor(listener) : []), ...also(who).map((p) => ({ id: p, title: part(p).title }))];
  return <main className="scene on-landing on-explain on-who">
    <Top />
    <section className="first">
      <div className={`told-to hue-${person(who).hue}`}>
      <h1>{t("Say it so they understand")}</h1>
      <p className="habit">{again ? <a href={part("words").href}>{t("Words to say today")}: {num(again)}</a> : t("A skill you can learn, a few minutes a day.")}</p>
      <Verse key={language} words={hero(language)} from={{ en: hard } as Record<Origin, string>} share={t("What they understand")} label={t("Example: the hard words of a sentence turn into everyday ones")} t={t} onMood={setMood} />
      <Listener of={who} mood={mood} />
      <Tongues /></div>
      <div className="choosing">
      <div className="ask" role="group" aria-labelledby="who"><h2 id="who">{t("Who are you talking to?")}</h2>
        <div className="people">{PERSONS.map((p) => <button key={p} className={`hue-${person(p).hue}`} aria-pressed={p === who} onClick={() => onWho(p)}><PersonIcon of={p} />{t(person(p).title)}</button>)}</div></div>
      <div className="ask" role="group" aria-labelledby="what"><h2 id="what">{t(listener ? "What will you explain?" : "What do you want to do?")}</h2>
        <div className="options">{what.map((x) => <button key={x.id} aria-pressed={x.id === about} onClick={() => onAbout(x.id)}>{t(x.title)}</button>)}
          {listener && <button aria-pressed={!about} onClick={() => onAbout("")}>{t("Something else")}</button>}</div>
        <p className="small">{t(place ? place.about : "Say it, see which words they may miss, and say it again.")}</p></div>
      <div className="act">{alert}
        <div className="doors">{place ? <a className="main link" href={place.href}>{t("Start")}</a> : <><button className="main" onClick={onTalk}>{t("Start talking")}</button>
          {onSample && <button className="text" onClick={onSample}>{t("Try an example")}</button>}
          <button className="text" onClick={onWrite}>{t("Check a written message")}</button></>}</div>
        {agreed && !place && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={onForget}>{t("Undo my agreement")}</button></p>}</div></div>
    </section></main>;
}
