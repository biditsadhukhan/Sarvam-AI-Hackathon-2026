"use client";
import { useEffect, useRef, useState } from "react";
import { hush, say } from "@/lib/audio";
import { LINE_LIMIT_MS, type Form } from "@/lib/game/judge";
import type { Language } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { NumberLine, VoiceGraph } from "./Scene";
import type { T } from "@/lib/messages";
import { played, PROBLEMS, remember, type Player } from "./shared";

type Text = { text: string; roman: string };
type Line = { id: string; draft: boolean; words: (Text & { swap: boolean })[] };
type Result = { transcript: string; score: number; words: (Text & { swapped: boolean; native: Form[] })[]; ranked: boolean; rank: number | null };

/** Pick a line, read it aloud and say the marked borrowed words in the native language. The microphone is open only while reading. */
export function Swap({ language, t, num, roman, player, onExit }: { language: Language; t: T; num: (n: number) => string; roman: boolean; player: Player; onExit: () => void }) {
  const [lines, setLines] = useState<Line[] | null>(null);
  const [line, setLine] = useState<Line | null>(null);
  const [phase, setPhase] = useState<"ready" | "listening" | "checking" | "result">("ready");
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState("");
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const visit = useRef(0); // goes up when a line is left, so that late answers are dropped
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  const show = (w: Text) => (roman ? w.roman : w.text);

  function shut() {
    visit.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null;
    hush();
  }
  async function loadLines() {
    setProblem("");
    try {
      const res = await fetch(`/game/items?language=${language}&mode=swap`);
      if (!res.ok) throw new Error("other");
      setLines((await res.json()).items);
    } catch (e) { trouble(e instanceof TypeError ? new Error("offline") : e); }
  }
  useEffect(() => {
    loadLines();
    const hidden = () => { if (document.hidden && mic.current) { shut(); setPhase("ready"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); shut(); };
  }, []);

  function open(l: Line | null) { shut(); setLine(l); setPhase("ready"); setResult(null); setProblem(""); window.scrollTo(0, 0); }
  /** The next line down the list not read today, or null after the last one. */
  function following(l: Line) {
    const all = lines ?? [], i = all.indexOf(l), done = played();
    return [...all.slice(i + 1), ...all.slice(0, i)].find((x) => !done.includes(`${language}:${x.id}`)) ?? null;
  }
  async function start(l: Line) {
    shut(); setProblem(""); setResult(null);
    const mine = visit.current;
    try {
      const stream = await openMic();
      if (mine !== visit.current) return close(stream);
      mic.current = stream;
      take.current = record(stream);
    } catch (e) { return trouble(e); }
    setPhase("listening");
    timer.current = window.setTimeout(() => finish(l), LINE_LIMIT_MS);
  }
  async function finish(l: Line) {
    const current = take.current;
    if (!current) return;
    take.current = null;
    clearTimeout(timer.current);
    const mine = visit.current;
    setPhase("checking");
    try {
      const audio = await current.stop();
      close(mic.current); mic.current = null;
      const out: Result = await send("/game/attempts", { language, mode: "swap", userId: player.id, nickname: player.nickname, itemId: l.id }, audio);
      remember(`${language}:${l.id}`);
      if (mine !== visit.current) return;
      setResult(out); setPhase("result");
      if (out.score < 100) return;
      await new Promise((r) => setTimeout(r, 4000)); // every word was swapped: time to read the result, then on to the next line
      if (mine === visit.current) open(following(l));
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase("ready"); } }
  }

  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem] ?? PROBLEMS.other)}</p>}</div>;
  const text = (l: Line) => l.words.map((w, i) => <span key={i}>{i > 0 && " "}{w.swap ? <mark>{show(w)}</mark> : show(w)}</span>);
  const back = (to: () => void, label: string) => <button className="back" onClick={to} aria-label={label}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>;

  if (!line) {
    const done = played();
    return <>
      <header>{back(onExit, t("Back"))}<h1>{t("Swap it")}</h1></header>
      <p className="lead">{t("Pick a line. Read it aloud, and say a {language} word in place of each marked one.")}</p>
      {alert}
      {problem && !lines && <button className="wide" onClick={loadLines}>{t("Try again")}</button>}
      {lines?.length === 0 && <p className="problem">{t("The lines are still being checked.")}</p>}
      <div className="lines">{lines?.map((l) => <button key={l.id} onClick={() => open(l)}>{text(l)}{done.includes(`${language}:${l.id}`) && <small>{t("Read today")}</small>}</button>)}</div>
    </>;
  }
  return <>
    <header>{back(() => open(null), t("Other lines"))}<h1 className="quiet">{t("Swap the marked words")}</h1></header>
    <p className="line">{text(line)}</p>
    {phase === "ready" && <>{alert}<button className="go" onClick={() => start(line)}>{t("Start reading")}</button></>}
    {phase === "listening" && <>
      <VoiceGraph stream={mic.current} />
      <NumberLine ms={LINE_LIMIT_MS} num={num} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening…")}</p>
      <button className="go" onClick={() => finish(line)}>{t("Done")}</button></>}
    {phase === "checking" && <p className="hint" aria-live="polite">{t("Checking…")}</p>}
    {phase === "result" && result && <>
      <div className={`answer ${result.score === 100 ? "right" : ""}`} aria-live="polite">
        <p>{result.score === 100 ? t("Brilliant! You swapped them all!") : result.score > 0 ? t("Nice! Here is the rest") : t("Here are some to learn")}</p>
        <ul className="swaps">{result.words.map((w, i) => <li key={i}>
          <span>{show(w)}</span>
          <button onClick={() => { visit.current++; say(w.native[0].text, language).catch(trouble); }} aria-label={t("Hear {word}", { word: w.native[0].roman })}>{show(w.native[0])}</button>
          <b className={w.swapped ? "yes" : ""}>{w.swapped ? t("Swapped") : t("Not yet")}</b></li>)}</ul>
        <p className="small">{t("Heard")}: {result.transcript || t("nothing")}</p>
        <p><b>{result.ranked ? `+${num(result.score)}` : t("Practice")}</b>{result.ranked && result.rank ? ` · ${t("Rank this week")}: ${num(result.rank)}` : ""}</p>
      </div>
      {alert}
      <button className="go" onClick={() => open(following(line))}>{following(line) ? t("Next line") : t("See all lines")}</button>
      {result.score < 100 && <button className="text" onClick={() => start(line)}>{t("Read it again for practice")}</button>}
    </>}
  </>;
}
