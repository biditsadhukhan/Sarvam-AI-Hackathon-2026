"use client";
import type { ReactNode } from "react";
import { hero } from "@/lib/explain/hero";
import { topicsFor } from "@/lib/explain/topics";
import { due } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { Example } from "../Example";
import { MicIcon } from "../guide/Guide";
import { isPlace, part, person, PERSONS, PersonIcon, PlaceIcon, type Person } from "../places";
import { useDeck } from "../practice/useDeck";
import { Top } from "../Top";
import { useAlso } from "../useAlso";
import { useSettings } from "../useSettings";

/** The first thing anyone sees. Who are you talking to, what do you want to do, and one button. */
export function Home({ who, about, alert, agreed, onWho, onAbout, onTalk, onWrite, onSample, onForget }: { who: Person; about: string; alert: ReactNode; agreed: boolean; onWho: (p: Person) => void; onAbout: (id: string) => void; onTalk: () => void; onWrite: () => void; onSample?: () => void; onForget: () => void }) {
  const { language, t, num } = useSettings(), [deck] = useDeck(), again = deck ? due(deck, language, today()).length : 0, also = useAlso(), { listener } = person(who);
  const place = isPlace(about) ? part(about) : null;
  const what = [...(listener ? topicsFor(listener) : []), ...also(who).map((p) => ({ id: p, title: part(p).title }))];
  return <main className="scene on-landing on-explain on-who">
    <Top />
    <section className="first">
      <div className={`told-to hue-${person(who).hue}`}>
        <h1>{t("Say it so they understand")}</h1>
        <p className="lead">{t("Say it, see which words they may miss, and say it again.")}</p>
        <Example words={hero(language)} of={who} label={t("Example: the hard words of a sentence turn into everyday ones")} />
        {again > 0 && <a className="wide link" href={part("words").href}>{t("Words to say today")}: {num(again)}</a>}</div>
      <div className="choosing">
      <div className="ask" role="group" aria-labelledby="who"><h2 id="who"><b aria-hidden="true">{num(1)}</b>{t("Who are you talking to?")}</h2>
        <div className="people">{PERSONS.map((p) => <button key={p} className={`hue-${person(p).hue}`} aria-pressed={p === who} onClick={() => onWho(p)}><PersonIcon of={p} />{t(person(p).title)}</button>)}</div></div>
      <div className="ask" role="group" aria-labelledby="what"><h2 id="what"><b aria-hidden="true">{num(2)}</b>{t(listener ? "What will you explain?" : "What do you want to do?")}</h2>
        <div className="options">{what.map((x) => <button key={x.id} aria-pressed={x.id === about} onClick={() => onAbout(x.id)}>{t(x.title)}</button>)}
          {listener && <button aria-pressed={!about} onClick={() => onAbout("")}>{t("Something else")}</button>}</div>
        {place && <p className="small">{t(place.about)}</p>}</div>
      <div className="act">{alert}
        <div className="doors">{place ? <a className="main link" href={place.href}>{t("Start")}</a> : <><button className="main" onClick={onTalk}><span className="with-mic"><MicIcon />{t("Start talking")}</span></button>
          {onSample && <button className="wide" onClick={onSample}>{t("Try an example")}</button>}
          <button className="wide" onClick={onWrite}>{t("Check a written message")}</button></>}</div>
        {agreed && !place && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={onForget}>{t("Undo my agreement")}</button></p>}</div></div>
    </section>
    <section className="can-do"><h2>{t("What you can do here")}</h2>
      <div className="cards">{PERSONS.flatMap(also).map((p) => <a key={p} className={`hue-${part(p).hue}`} href={part(p).href}><PlaceIcon of={p} /><b>{t(part(p).title)}</b><span>{t(part(p).about)}</span></a>)}</div></section></main>;
}
