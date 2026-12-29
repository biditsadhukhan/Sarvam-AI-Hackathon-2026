"use client";
import { useState } from "react";
import { hush } from "@/lib/audio";
import { goes, TOPIC_LIST, TOPICS, type TopicId } from "@/lib/guide/topics";
import { PROBLEMS } from "../game/shared";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { Install } from "../agent/Install";
import { MicIcon, openGuide, tell } from "./Guide";

/** The written guide. Every text can also be heard, for people who would rather listen than read. */
export function GuidePage() {
  const { screens, language, t } = useSettings(), [at, setAt] = useState<TopicId | null>(null), [problem, setProblem] = useState("");
  async function hear(id: TopicId) {
    if (at === id) { hush(); setAt(null); return; }
    setAt(id); setProblem("");
    try { await tell(id, screens, language); } catch (e) { const m = (e as Error).message; if (!/NotAllowed|Abort/.test((e as Error).name)) setProblem(PROBLEMS[m] ? m : "other"); }
    setAt((now) => (now === id ? null : now));
  }
  const parts = TOPIC_LIST.filter((id) => goes(id) && id !== "board"), rest = TOPIC_LIST.filter((id) => id !== "app" && !parts.includes(id));
  const entry = (id: TopicId) => <li key={id}><h3>{t(TOPICS[id].title)}</h3><p>{t(TOPICS[id].body)}</p>
    <div className="guide-do">{goes(id) && id !== "board" && <a className="wide link" href={goes(id)}>{t("Open")}</a>}<button className="text" aria-pressed={at === id} onClick={() => hear(id)}>{at === id ? t("Stop") : t("Hear it")}</button></div></li>;
  return <main className="scene on-guide">
    <Top at="guide" />
    <section><h1>{t("Guide")}</h1><p className="lead">{t(TOPICS.app.body)}</p><a className="wide link" href="/how">{t("How a lesson goes")}</a></section>
    <section className="guide-ask"><h2>{t("Not sure where to start? Just ask.")}</h2>
      <p>{t("The voice guide understands ten Indian languages and English, and answers in the one you speak.")}</p>
      <p className="small">{t("For example: “Open a story for my daughter.” or “Is my voice being saved?”")}</p>
      <button className="main" onClick={openGuide}><span className="with-mic"><MicIcon />{t("Ask the voice guide")}</span></button></section>
    <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
    <Install />
    <section><h2>{t("What you can do here")}</h2><ul className="topics">{parts.map(entry)}</ul></section>
    <section><h2>{t("Good to know")}</h2><ul className="topics">{rest.map(entry)}</ul></section>
  </main>;
}
