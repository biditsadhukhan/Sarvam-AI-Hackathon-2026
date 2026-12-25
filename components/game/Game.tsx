"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { hush, say } from "@/lib/audio";
import { LIMIT_MS, type Form } from "@/lib/game/judge";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import { close, openEar, openMic, record, send, untilSaid, type Ear } from "@/lib/game/mic";
import { cleanName, isId } from "@/lib/game/player";
import { AppLanguage, LearnLanguage } from "../Pickers";
import { useSettings } from "../useSettings";
import { GamePicture } from "./GamePicture";
import { Hero, ModeIcon, NumberLine, ScoreGraph, VoiceGraph } from "./Scene";
import { played, PROBLEMS, remember, type Player } from "./shared";
import { Swap } from "./Swap";
import { Talk } from "./Talk";

type RoundItem = { id: string; difficulty: string; draft: boolean };
type Result = { transcript: string; right: boolean; borrowed: string[]; native: Form[]; score: number; ranked: boolean; rank: number | null; known: number | null; of: number };
type Row = { rank: number; nickname: string; score: number; you: boolean };
type Board = { rows: Row[]; known: number; of: number };
type Phase = "ready" | "listening" | "checking" | "result" | "failed";

const ROUND = 5;
const THINK_MS = 1_500; // a pause this long after speaking ends the answer
const READ_MS = 1_500; // time to read a right answer before the next picture
const PLAYER = "borno-khata-player", SCRIPT = "borno-khata-script";
const LEVELS: [string, string][] = [["শুরু", "Starter"], ["শিক্ষার্থী", "Learner"], ["চেনা", "Regular"], ["পাকা", "Expert"], ["ওস্তাদ", "Master"]];
const HARD: Record<string, [string, string]> = { easy: ["সহজ", "Easy"], medium: ["মাঝারি", "Medium"], hard: ["কঠিন", "Hard"] };

export function Game() {
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<"home" | "round" | "end" | "swap" | "talk" | "upload">("home");
  const { ready, english, language, t, num, switchApp, learnLanguage } = useSettings();
  const [roman, setRoman] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [items, setItems] = useState<RoundItem[] | null>(null);
  const [queue, setQueue] = useState<RoundItem[]>([]);
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [result, setResult] = useState<Result | null>(null);
  const [marks, setMarks] = useState<number[]>([]); // points for each word of the round, in order
  const total = marks.reduce((a, b) => a + b, 0);
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [scores, setScores] = useState<Board | null>(null);
  const [problem, setProblem] = useState("");
  const [starting, setStarting] = useState(false);
  const mic = useRef<MediaStream | null>(null);
  const ear = useRef<Ear | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const began = useRef(0);
  const loads = useRef(0);
  const visit = useRef(0); // goes up when a round is left, so that late answers are dropped
  const turn = useRef(0); // goes up with every picture and every new try, so that only the one on screen moves the round on
  const lang = LANGUAGES[language];
  const key = (id: string) => `${language}:${id}`;
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };

  function shut() {
    visit.current++; turn.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    ear.current?.close(); ear.current = null;
    close(mic.current); mic.current = null;
    hush();
  }
  async function loadItems(l: Language) {
    setProblem(""); setItems(null);
    const mine = ++loads.current;
    try {
      const res = await fetch(`/game/items?language=${l}&mode=name`);
      if (!res.ok) throw new Error("other");
      const out = await res.json();
      if (mine === loads.current) setItems(out.items);
    } catch (e) { if (mine === loads.current) trouble(e instanceof TypeError ? new Error("offline") : e); }
  }
  useEffect(() => {
    setRoman(localStorage.getItem(SCRIPT) === "roman");
    try { const p = JSON.parse(localStorage.getItem(PLAYER) ?? ""); if (isId(p?.id) && cleanName(p.nickname)) setPlayer({ id: p.id, nickname: cleanName(p.nickname) }); } catch {}
    setLoaded(true);
    // Leaving the tab closes the microphone and ends the round; scores already made are kept.
    const hidden = () => { if (document.hidden && mic.current) { shut(); setScreen("home"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); shut(); };
  }, []);

  useEffect(() => { if (ready) { setScores(null); loadItems(language); } }, [ready, language]);

  useEffect(() => {
    if ((screen !== "home" && screen !== "end") || !loaded || !ready) return;
    let late = false;
    fetch(`/game/leaderboard?language=${language}&period=${period}`, player ? { headers: { "x-user-id": player.id } } : {})
      .then(async (r) => { const out = await r.json(); if (!late) setScores(r.ok ? out : null); })
      .catch(() => { if (!late) setScores(null); });
    return () => { late = true; };
  }, [screen, period, player, loaded, ready, language]);

  function join() {
    const p = { id: crypto.randomUUID(), nickname: cleanName(name) };
    try { localStorage.setItem(PLAYER, JSON.stringify(p)); } catch {}
    setPlayer(p);
  }
  async function start() {
    if (!items || starting) return;
    setStarting(true); setProblem("");
    try {
      shut();
      mic.current = await openMic();
      ear.current = openEar(mic.current);
      const done = played();
      const fresh = items.filter((i) => !done.includes(key(i.id)));
      const next = [...fresh, ...items.filter((i) => done.includes(key(i.id)))].slice(0, ROUND);
      setQueue(next); setAt(0); setMarks(next.map(() => 0)); setScreen("round");
      listen(next[0]);
    } catch (e) { trouble(e); }
    setStarting(false);
  }
  function listen(item: RoundItem) {
    hush(); setProblem(""); setResult(null);
    if (!mic.current) return;
    try { take.current = record(mic.current); } catch (e) { trouble(e); setPhase("failed"); return; }
    began.current = performance.now();
    setPhase("listening");
    timer.current = window.setTimeout(() => finish(item), LIMIT_MS);
    const mine = ++turn.current;
    const live = () => mine === turn.current && !!take.current;
    if (ear.current) untilSaid(ear.current, LIMIT_MS, THINK_MS, live).then((said) => { if (said && live()) finish(item, THINK_MS); });
  }
  /** `idleMs` is the silence that ended the answer. It does not count against the player's speed. */
  async function finish(item: RoundItem, idleMs = 0) {
    const current = take.current;
    if (!current || !player) return;
    take.current = null;
    clearTimeout(timer.current);
    const tookMs = Math.round(performance.now() - began.current - idleMs);
    const mine = visit.current, picture = turn.current;
    setPhase("checking");
    try {
      const out: Result = await send("/game/attempts", { language, mode: "name", userId: player.id, nickname: player.nickname, itemId: item.id, tookMs: String(tookMs) }, await current.stop());
      remember(key(item.id));
      if (mine !== visit.current) return;
      setResult(out); setPhase("result");
      if (out.ranked) setMarks((all) => all.map((m, i) => (i === at ? out.score : m)));
      await say(out.native[0].text, language).catch(() => {}); // a phone may refuse to play without a tap; the button is there
      if (!out.right) return;
      await new Promise((r) => setTimeout(r, READ_MS));
      if (picture === turn.current) advance.current();
    } catch (e) {
      if (mine !== visit.current) return;
      trouble(e); setPhase("failed");
    }
  }
  const advance = useRef(next);
  advance.current = next;
  function next() {
    turn.current++;
    if (at + 1 < queue.length) { setAt(at + 1); listen(queue[at + 1]); return; }
    shut(); setScreen("end");
  }

  const alert = <div role="alert">{problem && <p className="problem">{t(...(PROBLEMS[problem] ?? PROBLEMS.other))}</p>}</div>;
  const back = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>;
  const word = (f: Form) => (roman ? f.roman : f.text);
  const item = queue[at];

  const table = <section className="board">
    <h2>{t("সেরাদের তালিকা", "Leaderboard")}</h2>
    <div className="tabs">{(["week", "all"] as const).map((p) => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>{p === "week" ? t("এই সপ্তাহ", "This week") : t("সব সময়", "All time")}</button>)}</div>
    {!scores ? <p className="small">{t(...PROBLEMS.no_db)}</p> : <>
      {scores.rows.length === 0 ? <p>{t("এখনও কেউ খেলেননি। প্রথম নামটা আপনার হোক!", "Nobody has scored yet. Be the first!")}</p>
        : <ol>{scores.rows.map((r) => <li key={r.rank} className={r.you ? "you" : ""} style={{ "--part": r.score / Math.max(...scores.rows.map((x) => x.score)) } as CSSProperties}><span>{num(r.rank)}</span><b>{r.nickname}{r.you && ` (${t("আপনি", "you")})`}</b><i aria-hidden="true" /><span>{num(r.score)}</span></li>)}</ol>}
      {player && scores.of > 0 && <p>{t(`আপনার ${lang.bn}`, `Your ${lang.en}`)}: <b>{t(...LEVELS[Math.floor((scores.known / scores.of) * 4)])}</b> · {t(`${num(scores.of)}টার মধ্যে ${num(scores.known)}টা শব্দ`, `${scores.known} of ${scores.of} words`)}</p>}
    </>}
  </section>;

  return (
    <main className={`scene on-${screen}`}>
      {screen === "home" && <>
        <div className="intro">
        <header><a className="back" href="/game" aria-label={t("ফিরে যান", "Back")}>{back}</a><h1>{t("শব্দের খেলা", "Word game")}</h1><AppLanguage english={english} onSwitch={switchApp} /></header>
        <p className="lead">{t("চেয়ার তো জানেন, অন্য নামটাও জানেন কি?", "You know “chair”. Do you know the other word too?")}</p>
        {ready && <LearnLanguage t={t} language={language} onPick={learnLanguage} />}
        <div className="tabs" role="group" aria-label={t("লেখা", "Text")}>{[false, true].map((r) => <button key={String(r)} aria-pressed={roman === r} onClick={() => { setRoman(r); try { localStorage.setItem(SCRIPT, r ? "roman" : "native"); } catch {} }}>{r ? `Roman (${lang.sample.roman})` : `${lang.script} (${lang.sample.text})`}</button>)}</div>
        </div>
        <Hero key={language} from="chair" to={roman ? lang.sample.roman : lang.sample.text} />
        <div className="play">
        <a className="wide link" href="/learn">{t("আগে শব্দগুলো শিখে নিই", "Learn the words first")}</a>
        {loaded && !player && <form className="join" onSubmit={(e) => { e.preventDefault(); if (consent && cleanName(name).length > 1) join(); }}>
          <label className="field">{t("ডাকনাম", "Nickname")}<input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoComplete="off" /></label>
          <p className="small">{t("তালিকায় সবাই এই নামটা দেখবে। আসল নাম দেবেন না।", "Everyone sees this on the leaderboard. Don't use a real name.")}</p>
          <label className="tick"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{t("আমার বয়স ১৮ বা তার বেশি, অথবা আমার বাবা-মা খেলতে মত দিয়েছেন। খেলার সময় আমার গলা Sarvam AI-এর কাছে যায় লেখায় বদলানোর জন্য। এই অ্যাপ রেকর্ডিং রাখে না।", "I am 18 or older, or my parent has agreed to this. While I play, my voice goes to Sarvam AI to be turned into text. This app does not keep the recording.")}</span></label>
          <button className="go" disabled={!consent || cleanName(name).length < 2}>{t("এগিয়ে যাই", "Continue")}</button>
        </form>}
        {alert}
        {player && (items?.length === 0 ? <p className="problem">{t("শব্দগুলো এখনও যাচাই হচ্ছে। শিগগিরই খেলা শুরু হবে।", "The words are still being checked. The game opens soon.")}</p>
          : items ? <div className="modes">
            <button className="mode-name" disabled={starting} onClick={start}><ModeIcon mode="name" /><b>{t("নাম বলি", "Name it")}</b><small>{t(`ছবি দেখে ${lang.bn} নামটা বলুন`, `See a picture, say its ${lang.en} name`)}</small></button>
            <button className="mode-swap" onClick={() => setScreen("swap")}><ModeIcon mode="swap" /><b>{t("শব্দ বদলাই", "Swap it")}</b><small>{t(`লাইন পড়ুন, দাগানো শব্দ ${lang.inBn} বলুন`, "Read a line, swap the marked words")}</small></button>
            <button className="mode-talk" onClick={() => setScreen("talk")}><ModeIcon mode="talk" /><b>{t("মন খুলে বলি", "Free talk")}</b><small>{t(`আধ মিনিট বলুন, দেখুন কতটা ${lang.bn}`, `Talk for half a minute, see how much is ${lang.en}`)}</small></button>
            <button className="mode-upload" onClick={() => setScreen("upload")}><ModeIcon mode="upload" /><b>{t("রেকর্ডিং দিই", "Upload")}</b><small>{t("আগের রেকর্ডিং থেকে একই হিসেব", "The same report on a recording you have")}</small></button>
          </div>
          : problem && <button className="wide" onClick={() => loadItems(language)}>{t("আবার চেষ্টা করুন", "Try again")}</button>)}
        {items?.some((i) => i.draft) && <p className="small">{t("পরীক্ষামূলক: কিছু শব্দ এখনও যাচাই হয়নি।", "Test version: some words have not been reviewed yet.")} <a href={`/game/speech-test?language=${language}`}>Speech test</a></p>}
        </div>
        {table}
      </>}

      {screen === "round" && item && <>
        <header><button className="back" onClick={() => { shut(); setScreen("home"); }} aria-label={t("খেলা ছাড়ুন", "Leave the round")}>{back}</button>
          <h1 className="quiet">{t("এটা কী?", "What is this?")}</h1><span className="count">{num(at + 1)}/{num(queue.length)} · {num(total)}</span></header>
        <div className="stage">
        <div className="shown" key={`${at}-${item.id}`}><GamePicture id={item.id} label={item.id} /><small>{t(...HARD[item.difficulty])}</small></div>
        <div className="panel">
        {phase === "listening" && <>
          <VoiceGraph stream={mic.current} />
          <NumberLine ms={LIMIT_MS} num={num} />
          <p className="hint" aria-live="polite"><span className="dot" />{t(`শুনছি… ${lang.bn} নামটা বলুন`, `Listening… say its ${lang.en} name`)}</p>
          <button className="go" onClick={() => finish(item)}>{t("বলেছি", "Done")}</button></>}
        {phase === "checking" && <p className="hint" aria-live="polite">{t("মিলিয়ে দেখছি…", "Checking…")}</p>}
        {phase === "failed" && <>{alert}<button className="go" onClick={() => listen(item)}>{t("আবার বলি", "Try again")}</button><button className="text" onClick={next}>{t("পরেরটা", "Skip")}</button></>}
        {phase === "result" && result && <>
          <div className={`answer ${result.right ? "right" : ""}`} aria-live="polite">
            <p>{result.right ? t("দারুণ!", "Brilliant!") : result.borrowed.length ? t("ওটাও চলে! এই নামটাও জানেন?", "That works too! Do you know this one?") : t("এই নামটা শিখে নিন", "Here is one to learn")}</p>
            <button className="answer-word write" onClick={() => { turn.current++; say(result.native[0].text, language).catch(trouble); }}>{word(result.native[0])}
              <svg className="ear-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="currentColor" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg></button>
            {result.native.length > 1 && <p className="small">{t("এগুলোও ঠিক", "Also right")}: {result.native.slice(1).map(word).join(", ")}</p>}
            <p className="small">{t("শুনেছি", "Heard")}: {result.transcript || t("কিছু না", "nothing")}</p>
            <p><b>{result.ranked ? `+${num(result.score)}` : t("অনুশীলন", "Practice")}</b>{result.ranked && result.rank ? ` · ${t("এই সপ্তাহে স্থান", "Rank this week")}: ${num(result.rank)}` : ""}</p>
          </div>
          {alert}
          <button className="go" onClick={next}>{at + 1 < queue.length ? t("পরের ছবি", "Next picture") : t("শেষ করি", "Finish")}</button>
          {!result.right && <button className="text" onClick={() => listen(item)}>{t("আবার বলে দেখি (অনুশীলন)", "Say it again for practice")}</button>}
        </>}
        </div></div>
      </>}

      {screen === "swap" && player && <Swap language={language} t={t} num={num} roman={roman} player={player} onExit={() => setScreen("home")} />}

      {(screen === "talk" || screen === "upload") && <Talk key={screen} language={language} upload={screen === "upload"} t={t} num={num} roman={roman} onExit={() => setScreen("home")} />}

      {screen === "end" && <>
        <header><h1>{t("খেলা শেষ!", "Round over!")}</h1></header>
        <div className="stage">
        <ScoreGraph marks={marks} num={num} label={t("প্রতিটা শব্দের পর মোট পয়েন্ট", "Total points after each word")} />
        <div className="panel">
        <p className="score">{num(total)}</p>
        <p className="small">{t("প্রতিটা শব্দে দিনে একবারই পয়েন্ট, প্রথম চেষ্টায়। কাল আবার চেষ্টা করলে সেরাটা থাকবে।", "Each word earns points once a day, on the first try. Come back tomorrow and your best score counts.")}</p>
        {alert}
        <button className="go" disabled={starting} onClick={start}>{t("আবার খেলি", "Play again")}</button>
        <button className="text" onClick={() => setScreen("home")}>{t("শুরুতে ফিরি", "Back to start")}</button>
        </div></div>
        {table}
      </>}
    </main>
  );
}
