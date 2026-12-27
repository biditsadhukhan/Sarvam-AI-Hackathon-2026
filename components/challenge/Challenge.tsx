"use client";
import { useEffect, useRef, useState } from "react";
import { hush, say } from "@/lib/audio";
import { costs, TASKS, verdict } from "@/lib/challenge/score";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import { loans, type Word } from "@/lib/mirror/read";
import { useAccount } from "../account/useAccount";
import { Board } from "../game/Board";
import { TimeLeft, VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { Listener } from "../Listener";
import { Onward } from "../Onward";
import { Top } from "../Top";
import { useSettings } from "../useSettings";

const AGREED = "borno-khata-mirror-agreed"; // the same agreement as the mirror's: the same recording, sent to the same place
type Result = { words: Word[]; score: number; native: number; missed: number; short: boolean; ranked: boolean; rank: number | null };
type Phase = "ready" | "agree" | "listening" | "checking" | "result";

/** Half a minute on something silly, without English words that have a word of their own. */
export function Challenge() {
  const { language, t, num } = useSettings(), me = useAccount();
  const [phase, setPhase] = useState<Phase>("ready"), [at, setAt] = useState(0), [agreed, setAgreed] = useState(false);
  const [result, setResult] = useState<Result | null>(null), [problem, setProblem] = useState(""), [copied, setCopied] = useState(false);
  const mic = useRef<MediaStream | null>(null), take = useRef<ReturnType<typeof record> | null>(null), timer = useRef(0), visit = useRef(0);
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  const player = me?.player, asked = TASKS[at];

  function shut() {
    visit.current++; clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null; hush();
  }
  useEffect(() => {
    try { setAgreed(localStorage.getItem(AGREED) === "1"); } catch {}
    const from = TASKS.findIndex((x) => x.id === new URLSearchParams(location.search).get("task")); // a friend's link
    setAt(from >= 0 ? from : Math.floor(Math.random() * TASKS.length));
    const hidden = () => { if (document.hidden && mic.current) { shut(); setPhase("ready"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); shut(); };
  }, []);

  async function start() {
    shut(); setProblem(""); setCopied(false);
    const mine = visit.current;
    try {
      const stream = await openMic();
      if (mine !== visit.current) return close(stream);
      mic.current = stream; take.current = record(stream);
    } catch (e) { return trouble(e); }
    setPhase("listening"); window.scrollTo(0, 0);
    timer.current = window.setTimeout(finish, TALK_LIMIT_MS);
  }
  async function finish() {
    const current = take.current, mine = visit.current;
    if (!current) return;
    take.current = null; clearTimeout(timer.current); setPhase("checking");
    try {
      const audio = await current.stop();
      close(mic.current); mic.current = null;
      const [sound] = await pieces(audio, 30).catch(() => [audio]);
      const out: Result = await send("/challenge/play", { language, task: asked.id }, sound);
      if (mine !== visit.current) return;
      setResult(out); setPhase("result"); window.scrollTo(0, 0);
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase("ready"); } }
  }
  const go = () => { if (agreed) start(); else { setPhase("agree"); window.scrollTo(0, 0); } };
  const another = () => { setAt((at + 1) % TASKS.length); setProblem(""); };
  async function dare() {
    const text = `${t("I scored {n} out of 100 in {language}. Can you do better?", { n: num(result!.score) })} ${t(asked.text)}`, link = `${location.origin}/challenge?task=${asked.id}`;
    if (navigator.share) return void navigator.share({ text, url: link }).catch(() => {});
    try { await navigator.clipboard.writeText(`${text} ${link}`); setCopied(true); } catch { setProblem("other"); }
  }

  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>;
  const join = me?.open && !player?.nickname && <p>{t("Log in to put your score on the leaderboard.")} <a href="/login">{t(player ? "Choose a name" : "Log in")}</a></p>;
  const missed = result ? loans(result.words.filter(costs)) : [], free = result ? loans(result.words.filter((w) => w.kind === "loan" && !costs(w))) : [];

  if (phase === "ready") return <main className="scene on-landing on-challenge">
    <Top at="challenge" />
    <section className="first with-face hue-pink">
      <Listener of="grandmother" mood="listening" />
      <h1>{t("Can you speak only {language} for half a minute?")}</h1>
      <div className="dare"><p className="small">{t("Your challenge")}</p><p className="said">{t(asked.text)}</p><button className="text" onClick={another}>{t("Give me another one")}</button></div>
      <div className="act">{alert}<div className="doors"><button className="main" onClick={go}>{t("Start talking")}</button></div>
        <p className="small">{t("Every English word that has a {language} word costs you points. Words nobody can avoid, like “bus”, are free.")}</p>{join}</div>
    </section>
    <Board fresh={player?.nickname} /></main>;

  return <main className={`scene on-mirror on-challenge at-${phase}`}>
    <header><button className="back" onClick={() => { shut(); setProblem(""); setPhase("ready"); }} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 className="quiet">{t("Only {language}")}</h1></header>
    {phase === "agree" && <div className="two"><p className="said">{t(asked.text)}</p><div className="pane"><p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>
      {alert}<button className="main" onClick={() => { setAgreed(true); try { localStorage.setItem(AGREED, "1"); } catch {} start(); }}>{t("I agree, start talking")}</button></div></div>}
    {phase === "listening" && <div className="two"><p className="said">{t(asked.text)}</p><div className="pane"><VoiceGraph stream={mic.current} /><TimeLeft ms={TALK_LIMIT_MS} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening… no English words!")}</p><button className="main" onClick={finish}>{t("Done")}</button></div></div>}
    {phase === "checking" && <p className="said">{t(asked.text)}</p>}
    {phase === "checking" && <div className="thinking hue-pink"><Listener of="grandmother" mood="puzzled" /><p className="hint" aria-live="polite">{t("Your grandmother is thinking…")}</p></div>}
    {phase === "result" && result && (result.native + result.missed + free.length === 0 ? <><p className="lead">{t("No words were heard.")}</p><button className="main" onClick={start}>{t("Try again")}</button></> : <><div className="two">
      <div className="mark hue-pink" aria-live="polite"><Listener of="grandmother" mood={result.score >= 75 ? "glad" : result.score >= 55 ? "listening" : "puzzled"} /><p className="score">{num(result.score)}<small>/{num(100)}</small></p><p className="said">{t(verdict(result.score))}</p>
        {result.short && <p className="small">{t("That was short. Say more to earn more.")}</p>}
        {player?.nickname && me?.board && <p>{result.ranked ? t("Saved to the leaderboard.") : t("Practice. Each challenge counts once a day, on the first try.")}{result.rank ? ` ${t("Rank this week")}: ${num(result.rank)}` : ""}</p>}{join}</div><div>
      {missed.length > 0 && <section><h2>{t("These cost you points")}</h2>
        <ul className="swaps">{missed.map((w) => <li key={w.said}><span>{w.said}{w.times > 1 && ` ×${num(w.times)}`}</span>
          <button onClick={() => say(w.swap!.text, language).catch(trouble)} aria-label={t("Hear {word}", { word: w.swap!.roman })}>{w.swap!.text} <small>{w.swap!.roman}</small></button></li>)}</ul>
        <p className="small">{t("AI chose these words, and it can be wrong. Borrowed words are part of {language} too. This is only a game.")}</p></section>}
      {free.length > 0 && <p className="kept"><small>{t("Free of charge")}:</small> {free.map((w) => <span key={w.said}>{w.said}</span>)}</p>}
      {alert}<div className="next"><button className="main" onClick={dare}>{copied ? t("Copied. Now send it!") : t("Challenge a friend")}</button>
        <button className="wide" onClick={() => { another(); setPhase("ready"); }}>{t("Next challenge")}</button><button className="text" onClick={start}>{t("Try this one again")}</button></div></div></div>
      <Onward to="grandmother" />
      <Board fresh={result} /></>)}
  </main>;
}
