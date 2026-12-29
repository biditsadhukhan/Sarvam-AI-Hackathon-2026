"use client";
import { useEffect, useRef, useState } from "react";
import { hush, play } from "@/lib/audio";
import { backLink, open, type Back, type Told } from "@/lib/explain/link";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import { fill, loadMessages, type Messages, type Text } from "@/lib/messages";
import { TimeLeft, VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { MicIcon } from "../guide/Guide";
import { Listener } from "../Listener";
import { lessonOf, person } from "../places";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { Call } from "../agent/Call";
import { Result } from "../agent/Result";
import { inTheirs, Ways } from "../agent/Ways";
import "../explain/talk.css";
import "./listen.css";

/** Where a link that was sent leads: to a message to hear, or to what someone understood of it. All of it is in the link. */
export function Listen() {
  const { t } = useSettings(), [hash, setHash] = useState(() => location.hash);
  useEffect(() => { const on = () => setHash(location.hash); addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  const it = open(hash);
  if (it && "ask" in it) return <Call key={hash} {...it.ask} />;
  if (it && "done" in it) return <Result key={hash} {...it.done} />;
  if (it && "told" in it) return <Hear key={hash} {...it.told} />;
  if (it) return <Answer key={hash} {...it.back} />;
  return <main className="scene on-explain on-listen"><Top /><h1>{t("This link is not whole.")}</h1><p className="lead">{t("Part of it was cut off on the way. Ask them to send it again.")}</p>
    <a className="main link" href="/">{t("See what this app does")}</a></main>;
}

const Points = ({ of, yes, note, t }: { of: readonly Text[]; yes: boolean[]; note?: (i: number) => Text | null; t: (x: Text) => string }) => <ul className="points">{of.map((p, i) => { const more = note?.(i); return <li key={p}>{yes[i]
  ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={t("Understood")}><path d="M4 13l5 5L20 6" /></svg>
  : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={t("Not understood")}><path d="M6 6l12 12M18 6L6 18" /></svg>}<span>{t(p)}{more && <small>{t(more)}</small>}</span></li>; })}</ul>;

type Phase = "start" | "agree" | "listening" | "writing" | "checking" | "done";
/** Someone who may never have seen the app: the page is in the language of the message, and asks for one thing at a time. */
function Hear(told: Told) {
  const { language, listener, topic, text } = told, { tag, name } = LANGUAGES[language], hue = person(listener).hue;
  const [english, setEnglish] = useState(false), [messages, setMessages] = useState<Messages | null>(null);
  const [phase, setPhase] = useState<Phase>("start"), [heard, setHeard] = useState(false), [loading, setLoading] = useState(false), [read, setRead] = useState(false), [draft, setDraft] = useState("");
  const [problem, setProblem] = useState(""), [out, setOut] = useState<{ said: string; got: boolean[]; english: string | null } | null>(null), [words, setWords] = useState(""), [stream, setStream] = useState<MediaStream | null>(null);
  const live = useRef(true), sound = useRef<string | null>(null), take = useRef<ReturnType<typeof record> | null>(null), mic = useRef<MediaStream | null>(null), timer = useRef(0);
  const t = (x: Text) => fill((!english && messages?.[x]) || x, { language: name });
  const trouble = (e: unknown) => { const m = (e as Error).message; if (live.current) setProblem(PROBLEMS[m] ? m : "other"); };
  const shut = () => { clearTimeout(timer.current); take.current?.stop(); take.current = null; close(mic.current); mic.current = null; setStream(null); };

  useEffect(() => {
    live.current = true;
    loadMessages(language).then((m) => { if (live.current) setMessages(m); }, () => { if (live.current) { setMessages({}); setEnglish(true); } });
    inTheirs(language, "I listened. This is what I understood:").then((x) => { if (live.current) setWords(x); });
    const hidden = () => { if (document.hidden) { hush(); if (mic.current) { shut(); setPhase("start"); } } }; // the microphone never stays on behind another app
    document.addEventListener("visibilitychange", hidden);
    return () => { live.current = false; document.removeEventListener("visibilitychange", hidden); hush(); shut(); if (sound.current) URL.revokeObjectURL(sound.current); };
  }, []);

  async function listen() {
    setProblem(""); setLoading(true);
    try {
      if (!sound.current) {
        const res = await fetch("/explain/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, text }) }).catch(() => { throw new Error("offline"); });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "other");
        sound.current = URL.createObjectURL(await res.blob());
      }
      if (!live.current) return;
      setLoading(false); setHeard(true);
      await play(sound.current).catch(() => {}); // a browser may refuse the first time: the button stays
    } catch (e) { trouble(e); if (live.current) setRead(true); }
    if (live.current) setLoading(false);
  }
  async function speak() {
    hush(); setProblem("");
    try {
      const s = await openMic();
      if (!live.current) return close(s);
      mic.current = s; take.current = record(s); setStream(s); setPhase("listening");
      timer.current = window.setTimeout(finish, TALK_LIMIT_MS);
    } catch (e) { trouble(e); setPhase("start"); }
  }
  async function check(ask: () => Promise<{ said: string; got: boolean[]; english: string | null }>, back: Phase) {
    setProblem(""); setPhase("checking");
    try { const got = await ask(); if (live.current) { setOut(got); setPhase("done"); window.scrollTo(0, 0); } } catch (e) { trouble(e); if (live.current) setPhase(back); }
  }
  const fields = { language, listener, topic: topic.id, told: text };
  function finish() {
    const now = take.current;
    if (!now) return;
    take.current = null; clearTimeout(timer.current);
    check(async () => { const audio = await now.stop(); shut(); const [one] = await pieces(audio, 30).catch(() => [audio]); return send("/explain/back", fields, one); }, "start");
  }
  const write = () => check(async () => {
    const form = new FormData();
    for (const [k, v] of Object.entries({ ...fields, text: draft })) form.set(k, v);
    const res = await fetch("/explain/back", { method: "POST", body: form }).catch(() => { throw new Error("offline"); }), got = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(got.error ?? "other");
    return got;
  }, "writing");

  if (!messages) return <main className="scene" aria-busy="true" />;
  const ready = heard || read, missed = out ? topic.points.filter((_, i) => !out.got[i]) : [];
  return <main className={`scene on-explain on-listen hue-${hue}`} lang={english ? "en" : tag}>
    <header className="listen-top"><p className="brand">Akshara</p><button className="switch" onClick={() => setEnglish(!english)} lang={english ? tag : "en"}>{english ? name : "English"}</button></header>
    {phase !== "done" ? <>
      <div className="listen-who"><Listener of={listener} mood="listening" /><div><h1>{t("Someone wants to know: did I say it clearly?")}</h1>
        <p className="lead">{t("Listen first. Then say in your own words what you understood. This tests them, not you.")}</p></div></div>
      <section className="listen-card"><h2>{t("1. Listen")}</h2>
        <button className={ready ? "wide" : "main"} disabled={loading} onClick={listen}>{t(loading ? "Making it…" : heard ? "Hear it again" : "Hear the message")}</button>
        {read ? <p className="told" lang={tag}>{text}</p> : <button className="text" onClick={() => setRead(true)}>{t("Read it instead")}</button>}
        <p className="small">{t("A voice reads out what someone sent you. This app has not checked it.")}</p></section>
      <section className="listen-card" data-off={!ready || undefined}><h2>{t("2. Say what you understood")}</h2>
        {phase === "agree" && <p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>}
        {phase === "listening" && <><VoiceGraph stream={stream} /><TimeLeft ms={TALK_LIMIT_MS} /><p className="hint" aria-live="polite"><span className="dot" />{t("Listening… say what you understood")}</p></>}
        {phase === "checking" && <p className="hint" aria-live="polite">{t("Checking what came across…")}</p>}
        {phase === "writing" && <><label className="field">{t("Your answer")}<textarea lang={tag} rows={3} maxLength={600} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus /></label><p className="small">{t("The text goes to Sarvam AI. This app does not keep it. Leave out names and anything private.")}</p></>}
        <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
        {phase === "start" && <><button className="main" disabled={!ready} onClick={() => { hush(); setPhase("agree"); }}><span className="with-mic"><MicIcon />{t("Answer out loud")}</span></button><button className="text" disabled={!ready} onClick={() => { hush(); setPhase("writing"); }}>{t("Write the answer")}</button></>}
        {phase === "agree" && <><button className="main" onClick={speak}>{t("I agree, start talking")}</button><button className="text" onClick={() => setPhase("writing")}>{t("Write the answer")}</button></>}
        {phase === "listening" && <button className="main" onClick={finish}>{t("Done")}</button>}
        {phase === "writing" && <><button className="main" disabled={!draft.trim()} onClick={write}>{t("Answer")}</button><button className="text" onClick={() => setPhase("start")}>{t("Back")}</button></>}</section></>
    : out && <>
      <div className="listen-who"><Listener of={listener} mood="glad" /><div><h1>{t("Thank you. Now send your answer back.")}</h1><p className="lead">{t("They only see it when you send it.")}</p></div></div>
      <section className="listen-card"><h2>{t("You said")}</h2><p className="told" lang={tag}>{out.said}</p>
        <Ways text={words} subject={words} link={backLink({ ...told, text: out.said, got: out.got, english: out.english })} t={t} />
        <p className="small">{t("The link holds what you said, and anyone who has the link can read it.")}</p>
        <button className="text" onClick={() => { setOut(null); setPhase("start"); }}>{t("Say it again")}</button></section>
      {missed.length > 0 && <section className="listen-card"><h2>{t("Good to know as well")}</h2><ul className="aims">{missed.map((p) => <li key={p}><b aria-hidden="true">·</b>{t(p)}</li>)}</ul></section>}</>}
  </main>;
}

/** What a real person understood, for whoever explained it. A point they never said is not the listener's fault, so it says so. */
function Answer({ language, listener, topic, said, got, text, english }: Back) {
  const { t, num, screens } = useSettings(), n = got.filter(Boolean).length, all = got.length;
  return <main className={`scene on-explain on-listen hue-${person(listener).hue}`}><Top here={t(topic.title)} />
    <div className="listen-who"><Listener of={listener} mood={n === all ? "glad" : "puzzled"} /><div><p>{t(topic.title)}</p><h1>{t("What they understood")}: {num(n)}/{num(all)}</h1>
      <p className="lead">{t(n === all ? "All of it reached a real person." : "Something is still missing. Say it again, with what you know now.")}</p></div></div>
    <section className="listen-card"><h2>{t("What they said")}</h2><p className="told" lang={LANGUAGES[language].tag}>{text}</p>{english && screens === "en" && <p className="small" lang="en">{english}</p>}
      <Points of={topic.points} yes={got} note={(i) => (!said[i] && !got[i] ? "You had not said this." : null)} t={t} />
      <p className="small">{t("AI compared what they said with the lesson, and it can be wrong. Talk to them too.")}</p>
      <a className="main link" href={lessonOf({ listener, topic })}>{t("Say it again")}</a></section></main>;
}
