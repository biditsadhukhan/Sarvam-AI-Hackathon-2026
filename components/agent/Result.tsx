"use client";
import { askLink, type Done } from "@/lib/explain/link";
import { LANGUAGES } from "@/lib/game/languages";
import { Listener } from "../Listener";
import { person } from "../places";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { Verdict } from "./Call";

/** What came of it, for whoever gave the agent the message. It says what the agent had to explain again, and what a person still has to. */
export function Result({ first, got, said, asked, english, ...ask }: Done) {
  const { t, num, screens } = useSettings(), { language, listener, points } = ask, tag = LANGUAGES[language].tag, n = got.filter(Boolean).length, all = points.length, left = points.filter((_, i) => !got[i]);
  return <main className={`scene on-explain on-listen hue-${person(listener).hue}`}><Top at="agent" here={t("What they understood")} />
    <div className="listen-who"><Listener of={listener} mood={n === all ? "glad" : "puzzled"} /><div><h1>{t("They understood {n} of {all}", { n: num(n), all: num(all) })}</h1>
      <p className="lead">{t(n === all ? "They said all of it back in their own words." : "What is not clear yet needs you. Talk to them about it.")}</p></div></div>
    {asked && <section className="listen-card is-asked"><h2>{t("They have a question for you")}</h2><p className="told" lang={tag}>{asked}</p><p className="small">{t("The agent did not answer it. Only you can.")}</p></section>}
    <section className="listen-card"><h2>{t("Point by point")}</h2>
      <ul className="points">{points.map((p, i) => <li key={i} data-open={!got[i] || undefined}><Verdict ok={got[i]} t={t} /><span><span lang={tag}>{p}</span><small>{t(first[i] ? "Clear the first time" : got[i] ? "Clear after the agent explained it again" : "Not clear yet")}</small></span></li>)}</ul>
      <h2>{t("What they said")}</h2><p className="told" lang={tag}>{said}</p>{english && screens === "en" && <p className="small" lang="en">{english}</p>}
      <p className="small">{t("AI compared what they said with your message, and it can be wrong. For anything important, ask them yourself too.")}</p>
      <div className="hand">{left.length > 0 && <a className="main link" href={`/agent#${askLink({ ...ask, points: left })}`}>{t("Send only the part that is missing")}</a>}<a className={left.length ? "wide link" : "main link"} href="/agent">{t("Give the agent another message")}</a></div></section></main>;
}
