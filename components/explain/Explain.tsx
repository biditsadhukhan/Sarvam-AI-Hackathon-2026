"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { hush, say } from "@/lib/audio";
import type { Heard } from "@/lib/explain/ask";
import { LISTENERS, lost, once, type By, type Hard, type Listener } from "@/lib/explain/find";
import { example, topic as find, topicsFor } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import type { Text } from "@/lib/messages";
import { LONGEST } from "@/lib/message/text";
import { NumberLine, VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { Fill } from "../message/Fill";
import { Same } from "../message/Same";
import { Top } from "../Top";
import { useSettings } from "../useSettings";

const AGREED = "borno-khata-mirror-agreed"; // the same agreement as the mirror's: the same recording, sent to the same place
const WHO: Record<Listener, Text> = { patient: "A patient in a village", grandmother: "A grandmother", customer: "A first-time insurance customer", news: "Radio news listeners" };
const BY: Record<By, Text> = { person: "Checked by a person", list: "From our own list, not checked yet", ai: "Suggested by AI, not checked" };

type Phase = "ready" | "agree" | "write" | "listening" | "checking" | "result";

const LOCK = /\p{N}/u;
/** What was said, with the hard words marked, and for a policy the numbers that have to stay as they are. */
function Told({ words, hard, locked }: { words: string[]; hard: Hard[]; locked: boolean }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < words.length; i++) {
    const h = hard.find((x) => x.from === i);
    out.push(!h && locked && LOCK.test(words[i]) ? <span key={i} className="locked">{words[i]}</span> : h ? <mark key={i}>{words.slice(h.from, h.to + 1).join(" ")}</mark> : words[i], " ");
    if (h) i = h.to;
  }
  return <>{out}</>;
}

/** Explain something to a chosen listener, see the words they may miss, and say it again with fewer. */
export function Explain() {
  const { language, t, num } = useSettings();
  const [phase, setPhase] = useState<Phase>("ready");
  const [listener, setListener] = useState<Listener>("patient");
  const [about, setAbout] = useState<string>("bp"); // a topic, or "" for something else
  const [agreed, setAgreed] = useState(false);
  const [draft, setDraft] = useState("");
  const [source, setSource] = useState(""); // the English that the draft was translated from
  const [written, setWritten] = useState(false); // whether the last message was typed
  const [heard, setHeard] = useState<Heard | null>(null);
  const [tries, setTries] = useState<{ text: string; hard: number }[]>([]); // each try at this message, first to last
  const [problem, setProblem] = useState("");
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const visit = useRef(0); // goes up when a try is dropped, so that late answers are too
  const topic = find(about, listener), sample = example(language, listener), tag = LANGUAGES[language].tag;
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };

  function shut() {
    visit.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null;
    hush();
  }
  useEffect(() => {
    try { setAgreed(localStorage.getItem(AGREED) === "1"); } catch {}
    const hidden = () => { if (document.hidden && mic.current) { shut(); setPhase("ready"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); shut(); };
  }, []);

  // The phone's own back button goes back to the first screen, not out of this part.
  const away = phase !== "ready", stepped = useRef(false);
  useEffect(() => {
    if (away && !stepped.current) { stepped.current = true; history.pushState(null, ""); }
    else if (!away && stepped.current) { stepped.current = false; history.back(); }
  }, [away]);
  useEffect(() => {
    const back = () => { if (stepped.current) { stepped.current = false; leave(); } };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);

  async function start() {
    shut(); setProblem("");
    const mine = visit.current;
    try {
      const stream = await openMic();
      if (mine !== visit.current) return close(stream);
      mic.current = stream; take.current = record(stream);
    } catch (e) { return trouble(e); }
    setPhase("listening"); window.scrollTo(0, 0);
    timer.current = window.setTimeout(finish, TALK_LIMIT_MS);
  }
  function finish() {
    const current = take.current;
    if (!current) return;
    take.current = null;
    clearTimeout(timer.current);
    check(false, async (fields) => {
      const audio = await current.stop();
      close(mic.current); mic.current = null;
      const [sound] = await pieces(audio, 30).catch(() => [audio]); // one piece: Sarvam takes 30 seconds
      return send("/explain/check", fields, sound);
    });
  }
  async function check(typed: boolean, ask: (fields: Record<string, string>) => Promise<Heard>) {
    const mine = visit.current;
    setProblem(""); setPhase("checking");
    try {
      const out = await ask({ language, listener, ...(topic ? { topic: topic.id } : {}) });
      if (mine !== visit.current) return;
      setHeard(out); setWritten(typed);
      if (out.words.length) setTries((all) => [...all, { text: out.words.join(" "), hard: once(out.hard).length }]);
      setPhase("result"); window.scrollTo(0, 0);
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase(typed ? "write" : tries.length ? "result" : "ready"); } }
  }
  const checkText = () => check(true, async (fields) => {
    const form = new FormData();
    for (const [k, v] of Object.entries({ ...fields, text: draft })) form.set(k, v);
    let res: Response;
    try { res = await fetch("/explain/check", { method: "POST", body: form }); } catch { throw new Error("offline"); }
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error ?? "other");
    return out;
  });
  function leave() { shut(); setProblem(""); setHeard(null); setTries([]); setPhase("ready"); }
  const talk = () => { setProblem(""); if (agreed) start(); else setPhase("agree"); };
  const agree = (yes: boolean) => { setAgreed(yes); try { localStorage.setItem(AGREED, yes ? "1" : "0"); } catch {} };

  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem] ?? PROBLEMS.other)}</p>}</div>;
  const task = <div className="ask"><p className="said">{topic ? t(topic.title) : t("Explain it the way you would to them.")}</p>
    {topic && <><p>{t("Say these in your own words:")}</p><ul className="points">{topic.points.map((p) => <li key={p}><span aria-hidden="true">·</span>{t(p)}</li>)}</ul></>}</div>;

  if (phase === "ready") return <main className="scene on-landing on-explain">
    <Top at="explain" />
    <section className="first">
      <h1>{t("Will they understand you?")}</h1>
      <p className="lead">{t("Say it in {language}. See which words your listener may miss, then say it again.")}</p>
      <div className="ask" role="group" aria-labelledby="who"><h2 id="who">{t("Who are you talking to?")}</h2>
        <div className="options">{LISTENERS.map((l) => <button key={l} aria-pressed={l === listener} onClick={() => { setListener(l); if (about && !find(about, l)) setAbout(topicsFor(l)[0].id); }}>{t(WHO[l])}</button>)}</div></div>
      <div className="ask" role="group" aria-labelledby="what"><h2 id="what">{t("What will you explain?")}</h2>
        <div className="options">{topicsFor(listener).map((x) => <button key={x.id} aria-pressed={x.id === about} onClick={() => setAbout(x.id)}>{t(x.title)}</button>)}
          <button aria-pressed={!topic} onClick={() => setAbout("")}>{t("Something else")}</button></div></div>
      <div className="act">{alert}
        <div className="doors"><button className="main" onClick={talk}>{t("Start talking")}</button>
          <button className="text" onClick={() => { setProblem(""); setPhase("write"); }}>{t("Check a written message")}</button></div>
        {agreed && <p className="small">{t("The recording and its text go to Sarvam AI. This app keeps neither.")} <button className="plain" onClick={() => agree(false)}>{t("Undo my agreement")}</button></p>}</div>
    </section></main>;

  const gone = heard && tries.length > 1 ? lost(tries[0].text, heard.words.join(" ")) : [];
  const hard = heard ? once(heard.hard) : [], most = Math.max(1, ...tries.map((x) => x.hard));
  const now = tries.at(-1)?.text, first = (written && source) || tries[0]?.text;
  return <main className={`scene on-explain at-${phase}`}>
    <header><button className="back" onClick={leave} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 className="quiet">{t(WHO[listener])}</h1></header>

    {phase === "agree" && <>{task}
      <p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>
      {alert}<button className="main" onClick={() => { agree(true); start(); }}>{t("I agree, start talking")}</button></>}

    {phase === "write" && <>{task}
      <label className="field">{t("Your message")}<textarea lang={tag} rows={5} maxLength={LONGEST} value={draft} onChange={(e) => { setDraft(e.target.value); if (!e.target.value.trim()) setSource(""); }} /></label>
      {sample && !draft.trim() && <button className="text" onClick={() => { setAbout(topicsFor(listener)[0].id); setDraft(sample); setSource(""); }}>{t("Fill in an example")}</button>}
      <Fill text={draft} agreed={agreed} onAgree={() => agree(true)} onText={(text, from) => { setDraft(text); if (from) setSource(from); }} />
      <p className="small">{t("The text goes to Sarvam AI. This app does not keep it. Leave out names and anything private.")}</p>
      {alert}<button className="main" disabled={!draft.trim()} onClick={checkText}>{t("Check it")}</button></>}

    {phase === "listening" && <>{task}
      {hard.some((h) => h.easy) && <p className="kept" lang={tag}>{hard.filter((h) => h.easy).map((h) => <span key={h.from}>{h.easy!.text}</span>)}</p>}
      <VoiceGraph stream={mic.current} /><NumberLine ms={TALK_LIMIT_MS} num={num} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening… explain it to them")}</p>
      <button className="main" onClick={finish}>{t("Done")}</button></>}
    {phase === "checking" && <p className="hint" aria-live="polite">{t("Looking for hard words…")}</p>}

    {phase === "result" && heard && <>
      {!heard.words.length ? <p className="lead">{t("No words were heard.")}</p> : <>
        <h2 aria-live="polite">{hard.length ? t("Words they may miss: {n}", { n: num(hard.length) }) : t("We found no hard words.")}</h2>
        {tries.length > 1 && <ol className="tries">{tries.map((x, i) => <li key={i}><span>{t("Try {n}", { n: num(i + 1) })}</span><i style={{ "--part": x.hard / most } as CSSProperties} /><b>{num(x.hard)}</b></li>)}</ol>}
        <p className="told" lang={tag}><Told {...heard} locked={listener === "customer"} /></p>
        {gone.length > 0 && <p className="problem">{t("Numbers from your first try that are missing now: {numbers}", { numbers: gone.join(", ") })}</p>}
        {heard.explained.length > 0 && <p>{t("You explained: {words}", { words: heard.explained.join(", ") })}</p>}
        {topic && heard.points && <section><h2>{t("Did you say it all?")}</h2>
          <ul className="points">{topic.points.map((p, i) => <li key={p}>{heard.points![i]
            ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={t("Said")}><path d="M4 13l5 5L20 6" /></svg>
            : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={t("Not heard")}><path d="M6 6l12 12M18 6L6 18" /></svg>}<span>{t(p)}</span></li>)}</ul></section>}
        {hard.length > 0 && <section><h2>{t(listener === "customer" ? "Keep the word, and add what it means" : "Say this instead")}</h2>
          <ul className="swaps">{hard.map((h) => <li key={h.from}><span lang={tag}>{h.said}</span>
            {h.easy ? <button onClick={() => say(h.easy!.text, language).catch(trouble)} aria-label={t("Hear {word}", { word: h.easy.roman })}><span lang={tag}>{h.easy.text}</span><small>{t(BY[h.by])}</small></button>
              : <em>{t("No safe suggestion. Explain it in your own words.")}</em>}</li>)}</ul></section>}
        {now && first && first !== now && <Same key={now} before={first} now={now} />}
        <p className="small">{t(listener === "customer" ? "Explanations can be wrong, and policies differ. The policy document decides. Amounts, dates and conditions are never changed." : "Suggestions can be wrong. For a real health message, have a health worker check it first. Medicine names and amounts are never changed.")}</p></>}
      {alert}
      <div className="next">{written ? <button className="main" onClick={() => setPhase("write")}>{t("Change it and check again")}</button> : <button className="main" onClick={talk}>{t("Say it again")}</button>}
        <button className="text" onClick={leave}>{t("Explain something else")}</button></div></>}
  </main>;
}
