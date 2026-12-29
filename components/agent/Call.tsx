"use client";
import { useEffect, useRef, useState } from "react";
import { after, begin, inOne, LINES, opening, over, reply, type Course, type Heard, type Line } from "@/lib/agent/course";
import { hush, play } from "@/lib/audio";
import { doneLink, type Ask } from "@/lib/explain/link";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openEar, openMic, record, untilSaid, type Ear } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import { fill, loadMessages, type Messages, type Text } from "@/lib/messages";
import { TimeLeft, VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { Listener } from "../Listener";
import { person } from "../places";
import { inTheirs, WayIcon, Ways } from "./Ways";
import "./agent.css";

type Phase = "ring" | "say" | "hear" | "think" | "write" | "rest" | "end";
const SILENCE_MS = 10_000, PAUSE_MS = 2_200;
export const Bars = () => <span className="orb" aria-hidden="true"><b /><b /><b /><b /></span>;
export const Verdict = ({ ok, t }: { ok: boolean; t: (x: Text) => string }) => (ok
  ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={t("Understood")}><path d="M4 13l5 5L20 6" /></svg>
  : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={t("Not understood")}><path d="M6 6l12 12M18 6L6 18" /></svg>);

/**
 * The agent talks to the person a message is for, in place of whoever wrote it. It tells them, asks what they understood, and explains what did not come across again, until everything is clear or it
 * has tried twice. It says only its own fixed lines and the sentences that the sender approved. Nobody who opens this has seen the app before, so it looks and works like a phone call.
 */
export function Call(ask: Ask) {
  const { language, listener, from, points } = ask, { tag, name } = LANGUAGES[language];
  const [english, setEnglish] = useState(false), [messages, setMessages] = useState<Messages | null>(null), [back, setBack] = useState("");
  const [phase, setPhase] = useState<Phase>("ring"), [course, setCourse] = useState<Course>(() => begin(points.length)), [shown, setShown] = useState<Line[]>([]), [problem, setProblem] = useState(""), [draft, setDraft] = useState(""), [stream, setStream] = useState<MediaStream | null>(null);
  /** Goes up when a talk is stopped, so that whatever still arrives is dropped. */
  const visit = useRef(0), now = useRef(course), last = useRef<{ lines: Line[]; slow: boolean }>({ lines: [], slow: false }), early = useRef(false), silent = useRef(false), off = useRef(() => {}), clips = useRef(new Map<string, Promise<string>>()), glosses = useRef<string[]>([]);
  const t = (x: Text, parts: Record<string, string> = {}) => fill((!english && messages?.[x]) || x, { language: name, from, ...parts });
  const num = (n: number) => n.toLocaleString(english ? "en-IN" : `${tag}-IN`);
  /** What it says is always in their language, whatever the buttons are in. */
  const spoken = (l: Line) => ("point" in l ? l.point : fill(messages?.[l.text] ?? l.text, { from }));
  const stop = () => { visit.current++; off.current(); off.current = () => {}; hush(); };

  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (phase === "end") title.current?.focus(); }, [phase]); // the button that was pressed is gone
  useEffect(() => {
    loadMessages(language).then(setMessages, () => { setMessages({}); setEnglish(true); });
    inTheirs(language, "I listened. This is what I understood:").then(setBack);
    const hidden = () => { if (document.hidden) { stop(); setPhase((p) => (p === "ring" || p === "end" || p === "write" ? p : "rest")); } }; // the microphone never stays on behind another app
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); stop(); for (const c of clips.current.values()) c.then(URL.revokeObjectURL, () => {}); };
  }, []);

  /** One line as sound. Each is made once. */
  function voice(text: string, slow: boolean) {
    const key = `${slow}${text}`, had = clips.current.get(key);
    if (had) return had;
    const made = (async () => {
      const res = await fetch("/agent/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, text, slow }) }).catch(() => { throw new Error("offline"); });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "other");
      return URL.createObjectURL(await res.blob());
    })();
    clips.current.set(key, made); made.catch(() => clips.current.delete(key));
    return made;
  }
  /** Says the lines one after the other, each written out while it is heard. When there is no sound they all stand there to be read. */
  async function speak(lines: Line[], slow: boolean, mine: number) {
    if (silent.current) return setShown(lines);
    const made = lines.map((l) => voice(spoken(l), slow && "point" in l));
    try {
      for (const [i, line] of lines.entries()) {
        const url = await made[i];
        if (mine !== visit.current) return;
        setShown([line]); await play(url);
        if (mine !== visit.current) return;
      }
      setShown(lines.slice(-1));
    } catch { if (mine === visit.current) setShown(lines); }
  }
  async function turn(lines: Line[], slow: boolean) {
    const mine = visit.current;
    last.current = { lines, slow }; setProblem("");
    if (!over(now.current)) setPhase("say");
    await speak(lines, slow, mine);
    if (mine === visit.current && !over(now.current)) await listen();
  }

  /** The microphone opens by itself, as on a real call. Silence is asked about once, and then there are buttons. */
  async function listen(again = false) {
    if (silent.current) return setPhase("write");
    const mine = visit.current;
    let mic: MediaStream | null = null, ear: Ear | null = null, sound: Blob | null = null;
    try {
      mic = await openMic();
      if (mine !== visit.current) return close(mic);
      ear = openEar(mic); early.current = false;
      off.current = () => { ear?.close(); close(mic); setStream(null); };
      setStream(mic); setPhase("hear");
      const take = record(mic), gone = window.setTimeout(() => { early.current = true; }, TALK_LIMIT_MS);
      const spoke = await untilSaid(ear, SILENCE_MS, PAUSE_MS, () => mine === visit.current && !early.current), audio = await take.stop();
      clearTimeout(gone);
      if (mine !== visit.current) return;
      off.current(); if (spoke || early.current) sound = audio;
    } catch (e) { if (mine !== visit.current) return; off.current(); const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); return setPhase(m === "no_mic" ? "write" : "rest"); }
    if (sound) return answer({ audio: sound }, again);
    quiet(again);
  }
  async function quiet(again: boolean) {
    const mine = visit.current;
    if (again) { setProblem("bad_audio"); return setPhase("rest"); }
    setPhase("say"); await speak([{ text: LINES.quiet }], false, mine);
    if (mine === visit.current) await listen(true);
  }
  async function answer(how: { audio: Blob } | { text: string }, again = false) {
    const mine = visit.current, form = new FormData(), before = now.current;
    setProblem(""); setPhase("think");
    try {
      for (const [k, v] of Object.entries({ language, points: JSON.stringify(points), at: before.at === null ? "" : String(before.at) })) form.set(k, v);
      if ("text" in how) form.set("text", how.text); else { const [one] = await pieces(how.audio, 30).catch(() => [how.audio]); form.set("audio", one, "say"); }
      const res = await fetch("/agent/heard", { method: "POST", body: form }).catch(() => { throw new Error("offline"); }), out = await res.json().catch(() => ({})) as Heard & { english?: string | null; error?: string };
      if (mine !== visit.current) return;
      if (!res.ok) throw new Error(out.error ?? "other");
      const next = after(before, out), say = reply(before, next, points);
      if (out.english) glosses.current.push(out.english);
      now.current = next; setCourse(next); setDraft("");
      if (over(next)) { setPhase("end"); window.scrollTo(0, 0); }
      await turn(say.lines, say.slow);
    } catch (e) {
      if (mine !== visit.current) return;
      const m = (e as Error).message;
      if (m === "bad_audio" && "audio" in how) return quiet(again);
      setProblem(PROBLEMS[m] ? m : "other"); setPhase("text" in how ? "write" : "rest");
    }
  }

  /** The tap that answers also unlocks the sound on phones, with a chime, and asks for the microphone while that is heard. */
  async function start(read: boolean) {
    stop(); const mine = visit.current;
    now.current = begin(points.length); setCourse(now.current); glosses.current = []; silent.current = read; setShown([]); setPhase("say"); setProblem("");
    const lines = opening(points);
    if (!read) {
      const chime = play("/agent/ring.mp3").catch(() => {}); // the first line is being made meanwhile
      for (const l of lines) voice(spoken(l), false).catch(() => {});
      try { close(await openMic()); } catch { if (mine !== visit.current) return; setProblem("no_mic"); }
      await chime;
      if (mine !== visit.current) return;
    }
    await turn(lines, false);
  }
  const hangUp = () => { stop(); setPhase(now.current.first ? "end" : "ring"); };
  const repeat = () => { stop(); turn(last.current.lines, last.current.slow); };
  const write = () => { stop(); setProblem(""); setPhase("write"); };

  if (!messages) return <main className="scene" aria-busy="true" />;
  const n = course.got.filter(Boolean).length, all = points.length, whole = n === all;
  const top = <header className="listen-top"><p className="brand">Akshara</p><button className="switch" onClick={() => setEnglish(!english)} lang={english ? tag : "en"}>{english ? name : "English"}</button></header>;

  if (phase === "end") return <main className={`scene on-explain on-listen hue-${person(listener).hue}`} lang={english ? "en" : tag}>{top}
    <div className="listen-who"><Listener of={listener} mood={whole ? "glad" : "listening"} /><div><h1 tabIndex={-1} ref={title}>{t(whole ? "You understood everything" : "You understood {n} of {all}", { n: num(n), all: num(all) })}</h1>
      <p className="lead">{t("Now send your answer back. They only see it when you send it.")}</p></div></div>
    <section className="listen-card"><Ways text={back} subject={back} to={ask.back} t={t} link={doneLink({ ...ask, first: course.first!, got: course.got, said: inOne(course.said, language).slice(0, 600), asked: course.asked, english: inOne(glosses.current).slice(0, 600) || null })} />
      {course.asked && <p>{t("Your question goes with it:")} <b lang={tag}>{course.asked}</b></p>}
      <p className="small">{t("The link holds what you said, and anyone who has the link can read it.")}</p></section>
    <section className="listen-card"><h2>{t("What you were told")}</h2><ul className="points">{points.map((p, i) => <li key={i}><Verdict ok={course.got[i]} t={t} /><span lang={tag}>{p}</span></li>)}</ul>
      {!whole && <p>{t("Please ask them about the part that is not clear yet.")}</p>}
      <button className="text" onClick={() => start(silent.current)}>{t("Hear it from the beginning")}</button></section></main>;

  return <main className={`scene on-explain on-listen on-call hue-${person(listener).hue}`} lang={english ? "en" : tag}>{top}
    <section className="call" data-phase={phase}>
      <div className={`call-face is-${phase === "say" || phase === "ring" ? "speaking" : phase === "hear" ? "listening" : "thinking"}`}><Bars /></div>
      {phase === "ring" ? <>
        <h1>{t("{from} wants to explain something to you")}</h1>
        <p className="lead">{t("A computer voice tells you, and then asks what you understood. You can answer in your own words.")}</p>
        <button className="main" onClick={() => start(false)}><WayIcon of="phone" /><span>{t("Answer the call")}</span></button>
        <button className="text" onClick={() => start(true)}>{t("Read it instead")}</button>
        <p className="small">{t("By answering you say that you are 18 or older, or that a parent has agreed. What you say goes to Sarvam AI. This app keeps nothing.")}</p>
        <p className="small">{t("This app has not checked who sent this. Never tell anyone a PIN or an OTP.")}</p></>
      : <>
        <p className="call-who"><b>{t("{from} asked this voice to explain it")}</b><span>{t("Clear so far: {n} of {all}", { n: num(n), all: num(all) })}</span></p>
        <div className="call-dots" aria-hidden="true">{course.got.map((g, i) => <i key={i} data-got={g || undefined} data-at={course.at === i || undefined} />)}</div>
        <div className="call-says" aria-live="polite">{phase === "think" ? <p>{t("One moment…")}</p> : shown.map((l, i) => <p key={i} lang={tag}>{spoken(l)}{english && "text" in l && <small lang="en">{fill(l.text, { from })}</small>}</p>)}</div>
        {phase === "hear" && <><VoiceGraph stream={stream} /><TimeLeft ms={TALK_LIMIT_MS} /><p className="hint"><span className="dot" />{t("Listening… say what you understood")}</p></>}
        {phase === "write" && <label className="field">{t("Your answer")}<textarea lang={tag} rows={3} maxLength={600} value={draft} onChange={(e) => setDraft(e.target.value)} /></label>}
        <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
        {phase === "hear" && <button className="main" onClick={() => { early.current = true; }}>{t("Done")}</button>}
        {phase === "rest" && <button className="main" onClick={() => { stop(); setProblem(""); listen(true); }}>{t("Answer out loud")}</button>}
        {phase === "write" && <button className="main" disabled={!draft.trim()} onClick={() => answer({ text: draft.trim() })}>{t("Answer")}</button>}
        <div className="call-do">
          {(phase === "hear" || phase === "rest" || (phase === "write" && !silent.current)) && last.current.lines.length > 0 && <button className="wide" onClick={repeat}>{t("Hear it again")}</button>}
          {(phase === "hear" || phase === "rest") && <button className="wide" onClick={write}>{t("Write the answer")}</button>}
          <button className="call-end" onClick={hangUp} aria-label={t("Hang up")} title={t("Hang up")}><WayIcon of="phone" /></button></div></>}
    </section></main>;
}
