"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { hush, say } from "@/lib/audio";
import { BY } from "@/lib/explain/find";
import { topic } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openEar, openMic, record, send, untilSaid, type Ear } from "@/lib/game/mic";
import { answered, due, firsts, forms, known, learning, nextDay, sayable, starters, type Card } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { PROBLEMS } from "../game/shared";
import { VoiceGraph } from "../game/Scene";
import { MicIcon } from "../guide/Guide";
import { homeOf, person } from "../places";
import { Fading } from "../Sketch";
import { Steps } from "../Steps";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { change, forget, useDeck } from "./useDeck";

const AGREED = "borno-khata-mirror-agreed"; // the same agreement as on the home page: a recording, sent to the same place
const SILENCE_MS = 7_000, PAUSE_MS = 1_000;
type Phase = "ask" | "agree" | "listening" | "checking" | "shown";

/** The last step: the hard words you said come back until the easier ones are the first that come to mind. */
export function Practice() {
  const { language, t, num, date } = useSettings(), tag = LANGUAGES[language].tag;
  const [deck, setDeck] = useDeck(), [round, setRound] = useState<Card[] | null>(null), [at, setAt] = useState(0), [right, setRight] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask"), [knew, setKnew] = useState<boolean | null>(null), [heard, setHeard] = useState(""), [problem, setProblem] = useState("");
  const [stream, setStream] = useState<MediaStream | null>(null), turn = useRef(0), early = useRef(false), off = useRef(() => {});
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  const stop = () => { turn.current++; off.current(); off.current = () => {}; setStream(null); hush(); };
  useEffect(() => {
    const hidden = () => { if (document.hidden) { stop(); setPhase((p) => (p === "listening" || p === "checking" ? "ask" : p)); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); stop(); };
  }, []);

  if (!deck) return <main className="scene on-practice"><Top at="words" /></main>;
  const day = today(), waiting = due(deck, language, day), all = learning(deck, language), first = all ? waiting : starters(language, day), card = round?.[at];
  const begin = (cards: Card[]) => { setRound(cards); setAt(0); setRight(0); clear(); window.scrollTo(0, 0); };
  function clear() { stop(); setPhase("ask"); setKnew(null); setHeard(""); setProblem(""); }

  /** The answer, in sight and out loud. `yes` is null when only the speaker can tell whether they knew it. */
  function show(yes: boolean | null) {
    setKnew(yes); setPhase("shown");
    if (yes !== null) settle(yes);
    say(card!.easy.text, language).catch((e) => { if (!/NotAllowed|Abort/.test(e.name)) trouble(e); });
  }
  function settle(yes: boolean) { setDeck(change((d) => answered(d, card!, yes, today()))); if (yes) setRight((n) => n + 1); }
  function next() { clear(); setAt(at + 1); }
  function judge(yes: boolean) { settle(yes); next(); }

  async function listen() {
    let ok = false;
    try { ok = localStorage.getItem(AGREED) === "1"; } catch {}
    if (!ok) return setPhase("agree");
    stop(); setProblem(""); setHeard("");
    const mine = turn.current, live = () => mine === turn.current;
    let mic: MediaStream | null = null, ear: Ear | null = null;
    try {
      mic = await openMic();
      if (!live()) return close(mic);
      ear = openEar(mic); off.current = () => { ear?.close(); close(mic); };
      setStream(mic); setPhase("listening"); early.current = false;
      const take = record(mic), spoke = await untilSaid(ear, SILENCE_MS, PAUSE_MS, () => live() && !early.current), audio = await take.stop();
      if (!live()) return;
      off.current(); setStream(null);
      if (!spoke && !early.current) { setProblem("silent"); return setPhase("ask"); }
      setPhase("checking");
      const out = await send("/api/say", { language, kind: "word", form: forms(card!.easy) }, audio);
      if (!live()) return;
      setHeard(String(out.transcript).replace(/[\s।.!?]+$/, "")); show(!!out.right);
    } catch (e) { if (live()) { stop(); trouble(e); setPhase("ask"); } }
  }
  const alert = <div role="alert">{problem && <p className="problem">{t(problem === "silent" ? "Nothing was heard. Try again." : PROBLEMS[problem])}</p>}</div>;

  if (card) return <main className="scene on-practice at-card">
    <header><button className="back" onClick={() => { clear(); setRound(null); }} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 className="quiet">{t("Say it in easier words")}</h1><span className="count">{num(at + 1)}/{num(round!.length)}</span></header>
    <div className="two"><div className={`flip ${phase === "shown" ? "turned" : ""}`}><p className="was" lang={tag}>{card.hard}</p>
      {phase === "shown" && <button key={card.hard} className="now" onClick={() => say(card.easy.text, language).catch(trouble)} aria-label={t("Hear {word}", { word: card.easy.roman })}><span lang={tag}>{card.easy.text}</span><i>{card.easy.roman}</i></button>}
      {phase === "shown" && <small>{t(BY[card.by])}</small>}</div>
    <div>{phase === "agree" && <><p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>
      <button className="main" onClick={() => { try { localStorage.setItem(AGREED, "1"); } catch {} listen(); }}>{t("I agree, start talking")}</button></>}
    {phase === "listening" && <VoiceGraph stream={stream} />}
    <p className="hint" aria-live="polite">{phase === "listening" ? <><span className="dot" />{t("Listening… your turn to say it")}</> : phase === "checking" ? t("Checking…") : phase !== "shown" ? "" : knew ? t("That's it!") : knew === false ? <>{t("Heard")}: {heard || t("nothing")}. {t("This one will come back today.")}</> : t("Did you know it?")}</p>
    {alert}
    {phase === "ask" && <div className="next">{sayable(card.easy) ? <><button className="main" onClick={listen}><span className="with-mic"><MicIcon />{t("Say it")}</span></button><button className="wide" onClick={() => show(null)}>{t("Show me")}</button></>
      : <><p>{t("Say it out loud to yourself, then look.")}</p><button className="main" onClick={() => show(null)}>{t("Show me")}</button></>}</div>}
    {phase === "listening" && <button className="main" onClick={() => { early.current = true; }}>{t("Done")}</button>}
    {phase === "shown" && (knew === null ? <div className="next"><button className="main" onClick={() => judge(true)}>{t("I knew it")}</button><button className="wide" onClick={() => judge(false)}>{t("Not yet")}</button></div>
      : <button className="main" onClick={next}>{t("Next")}</button>)}</div></div>
  </main>;

  const tries = firsts(deck, language), most = Math.max(1, ...tries.map((f) => f.hard)), back = nextDay(deck, language, day);
  return <main className="scene on-landing on-practice">
    <Top at="words" />
    <Steps of={["Say it", "See it", "Answer them", "Remember it"]} at={3} />
    <section className="first with-sketch"><Fading /><h1>{t(round ? "Well done. That is today's practice." : "Make the easy word come first")}</h1>
      <p className="lead">{round ? t("You knew {n} of {all}.", { n: num(right), all: num(round.length) }) : t("Explaining simply is a skill. The hard words you say come back here, today, tomorrow, and then less and less often, until the easy ones come by themselves.")}</p>
      {all > 0 && <dl className="sums"><div><dt>{t("Words to say today")}</dt><dd>{num(waiting.length)}</dd></div><div><dt>{t("Words you know now")}</dt><dd>{num(known(deck, language))}<small>/{num(all)}</small></dd></div><div><dt>{t("Days practised")}</dt><dd>{num(deck.days.length)}</dd></div></dl>}
      <div className="act">{first.length > 0 ? <button className="main" onClick={() => begin(first)}>{all ? first.length === 1 ? t("Practise 1 word") : t("Practise {n} words", { n: num(first.length) }) : t("Start with {n} common words", { n: num(first.length) })}</button>
        : <a className="main link" href={homeOf("patient")}>{t("Explain something")}</a>}
        {first.length === 0 && <p className="small">{back ? t("Your words come back on {date}.", { date: date(new Date(`${back}T12:00`)) }) : t("Explain something first. The words that may be hard for your listener are kept here.")}</p>}
        {first.length > 0 && <a className="text link" href={homeOf("patient")}>{t("Explain something")}</a>}</div>
    </section>
    {tries.length > 0 && <section className="firsts"><h2>{t("Hard words in your first try")}</h2><p className="small">{t("This is the number that should go down.")}</p>
      <ol className="tries">{tries.map((f, i) => <li key={i}><span>{f.topic && topic(f.topic, f.listener) ? t(topic(f.topic, f.listener)!.title) : t(person(f.listener).title)} <small>{date(new Date(`${f.day}T12:00`))}</small></span><i style={{ "--part": f.hard / most } as CSSProperties} /><b>{num(f.hard)}</b></li>)}</ol></section>}
    {(all > 0 || tries.length > 0) && <p className="small">{t("Your words are kept only in this browser.")} <button className="plain" onClick={() => { if (confirm(t("Delete all your words and results?"))) { setDeck(forget()); setRound(null); } }}>{t("Delete them")}</button></p>}
  </main>;
}
