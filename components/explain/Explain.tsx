"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { hush, say } from "@/lib/audio";
import type { Heard } from "@/lib/explain/ask";
import { BY, lost, once, type Hard, type Listener as Listening } from "@/lib/explain/find";
import { takes, unasked, wordsFor } from "@/lib/explain/draft";
import { gaps, talks } from "@/lib/explain/gaps";
import { example, lessonAt, LESSONS, topic as find, topicsFor } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import { LONGEST } from "@/lib/message/text";
import { addFirst, keep, result, understood } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { TimeLeft, VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { MicIcon } from "../guide/Guide";
import { Fill } from "../message/Fill";
import { Same } from "../message/Same";
import { Listener } from "../Listener";
import { Onward } from "../Onward";
import { lessonOf, need, part, person, type NeedId, type Place } from "../places";
import { change, useDeck } from "../practice/useDeck";
import { Steps } from "../Steps";
import { moodAt, Swap, turn } from "../Swap";
import { useSettings } from "../useSettings";
import { Change, type Shot } from "./Change";
import { Clear } from "./Clear";
import { Lesson, nextLesson, Yours } from "./Lesson";
import { Note } from "./Note";
import { Real } from "./Real";
import { Talk } from "./Talk";

const AGREED = "borno-khata-mirror-agreed"; // the same agreement as the mirror's: the same recording, sent to the same place
const NEXT: Partial<Record<Listening, Place>> = { patient: "health", grandmother: "challenge", news: "mirror" }; // what else there is for the same problem

type Phase = "ready" | "agree" | "write" | "listening" | "checking" | "result" | "talk";

const LOCK = /\p{N}/u;
const END = /[\s।,.!?;:]+$/u;
/** What was said, with the hard words marked, and for a policy the numbers that have to stay as they are. A hard word that has an everyday one turns into it when it is touched. In a policy the word stays, and what it means is added. */
function Told({ words, hard, locked, turned, onTurn }: { words: string[]; hard: Hard[]; locked: boolean; turned: number[]; onTurn: (i: number) => void }) {
  const out: ReactNode[] = [];
  const hardWord = (h: Hard) => { const said = words.slice(h.from, h.to + 1).join(" "), end = said.match(END)?.[0] ?? "";
    return h.easy ? <Swap key={h.from} said={said} easy={(locked ? `${said.replace(END, "")} (${h.easy.text})` : h.easy.text) + end} turned={turned.includes(h.from)} onTurn={() => onTurn(h.from)} /> : <mark key={h.from}>{said}</mark>; };
  for (let i = 0; i < words.length; i++) {
    const h = hard.find((x) => x.from === i);
    out.push(!h && locked && LOCK.test(words[i]) ? <span key={i} className="locked">{words[i]}</span> : h ? hardWord(h) : words[i], " ");
    if (h) i = h.to;
  }
  return <>{out}</>;
}

/** The app's one path: say it, see the words they may miss, ask what they understood, answer their questions, and remember the easier words. `slug` is a lesson of the problem, as in `/clinic/bp`, or what is free there, as in `/clinic/own`. */
export function Explain({ problem: id, slug }: { problem: NeedId; slug: string }) {
  const { language, t, num } = useSettings();
  const [phase, setPhase] = useState<Phase>("ready"), [deck] = useDeck();
  const at = need(id), free = at.free!, own = slug === free.slug, who = own ? free.to : at.of, listener = person(who).listener!;
  const [about, setAbout] = useState(own ? "" : slug); // a topic, or "" for something else
  const [agreed, setAgreed] = useState(false);
  const [draft, setDraft] = useState("");
  const [source, setSource] = useState(""); // the English that the draft was translated from
  const [written, setWritten] = useState(false); // whether the last message was typed
  const [heard, setHeard] = useState<Heard | null>(null);
  const [tries, setTries] = useState<{ text: string; hard: number; /** Written by the app: one of its examples, or what its agent wrote. */ given: boolean }[]>([]); // each try at this message, first to last
  const [theirs, setTheirs] = useState(""); // what the agent wrote, when it is used as it is
  const [kept, setKept] = useState(0); // how many words of the first try went to practice
  const [end, setEnd] = useState<{ all: boolean; own: boolean; /** The first time and this time, when there are two to compare. */ change: { before: Shot; now: Shot } | null } | null>(null); // how the talk went: whether everything came across, and whether the speaker did it alone
  const [problem, setProblem] = useState(""), [turned, setTurned] = useState<number[]>([]); // the hard words that were touched
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const firstHard = useRef<Hard[]>([]); // of the first try, with the everyday words that were offered for them
  const visit = useRef(0); // goes up when a try is dropped, so that late answers are too
  const topic = find(about, listener), sample = example(language, listener, own), tag = LANGUAGES[language].tag;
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
      const got = await ask({ language, listener, ...(topic ? { topic: topic.id } : {}) });
      if (mine !== visit.current) return;
      const out = tries.length ? { ...got, hard: unasked(got.hard, firstHard.current) } : got; // whoever says the word they were given has done it right
      if (!tries.length) firstHard.current = out.hard;
      setHeard(out); setTurned([]); setWritten(typed);
      if (out.words.length && !tries.length) store(out, typed);
      if (out.words.length) setTries((all) => [...all, { text: out.words.join(" "), hard: once(out.hard).length, given: typed && (out.words.join(" ") === theirs || (!!sample && (draft === sample.formal || draft === sample.simple))) }]);
      setPhase("result"); window.scrollTo(0, 0);
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase(typed ? "write" : tries.length ? "result" : "ready"); } }
  }
  /** The hard words of a first try are what there is to learn. The example's are too, but its number says nothing about the speaker. */
  function store(out: Heard, typed: boolean) {
    const hard = once(out.hard), day = today(), own = !typed || draft !== sample?.formal;
    change((d) => { const next = keep(d, hard, language, day); return own ? addFirst(next, { language, listener, topic: topic?.id ?? "", day, hard: hard.length }) : next; });
    setKept(hard.filter((h) => h.easy).length);
  }
  const checkText = (text = draft) => check(true, async (fields) => {
    const form = new FormData();
    for (const [k, v] of Object.entries({ ...fields, text })) form.set(k, v);
    let res: Response;
    try { res = await fetch("/explain/check", { method: "POST", body: form }); } catch { throw new Error("offline"); }
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error ?? "other");
    return out;
  });
  function leave() { shut(); setAbout(own ? "" : slug); setProblem(""); setHeard(null); setTries([]); setKept(0); setEnd(null); setTheirs(""); setPhase("ready"); }
  const talk = () => { setProblem(""); setEnd(null); if (agreed) start(); else { setPhase("agree"); window.scrollTo(0, 0); }; };
  const agree = (yes: boolean) => { setAgreed(yes); try { localStorage.setItem(AGREED, yes ? "1" : "0"); } catch {} };

  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem] ?? PROBLEMS.other)}</p>}</div>;
  const task = <div className="ask"><p className="said">{topic ? t(topic.title) : t("Explain it the way you would to them.")}</p>
    {topic && <><p>{t("Say these in your own words:")}</p><ul className="points">{topic.points.map((p) => <li key={p}><span aria-hidden="true">·</span>{t(p)}</li>)}</ul></>}</div>;

  /** The example of a lesson is about the first topic, so that its points can be ticked off. */
  const trySample = () => { if (!own) setAbout(topicsFor(listener)[0].id); setDraft(sample!.formal); setSource(""); setProblem(""); setPhase("write"); };

  const doors = { problem: id, alert, agreed, onTalk: talk, onWrite: () => { setProblem(""); setPhase("write"); }, onSample: sample && (!topic || topic.id === topicsFor(listener)[0].id) ? trySample : undefined, onForget: () => agree(false) };
  if (phase === "ready") return own ? <Yours {...doors} /> : <Lesson at={lessonAt(listener, slug)} {...doors} />;

  const gone = heard && tries.length > 1 ? lost(tries[0].text, heard.words.join(" ")) : [];
  const hard = heard ? once(heard.hard) : [], most = Math.max(1, ...tries.map((x) => x.hard));
  const fromSample = written && !!sample && draft === sample.formal; // the simple one is ready, for whoever has no keyboard for the language
  const now = tries.at(-1)?.text, first = (written && source) || tries[0]?.text;
  const sampled = !!tries.at(-1)?.given; // the app said it, not the speaker
  const meets = !!heard?.words.length && talks(listener); // someone who can answer back
  const words = kept === 1 ? t("Practise 1 word") : t("Practise {n} words", { n: num(kept) });
  const practise = <a className="main link" href={part("words").href}>{words}</a>;
  /** Another try at the whole message. */
  const again = (main: boolean) => <button className={main ? "main" : "text"} onClick={!written ? talk : fromSample ? () => { setDraft(sample!.simple); checkText(sample!.simple); } : () => setPhase("write")}>{t(!written ? "Say it again" : fromSample ? "See it said simply" : "Change it and check again")}</button>;
  /** The talk is over. What came across counts for the lesson only when the speaker did it alone. */
  const over = (n: number, helped: boolean) => {
    const own = !helped && !sampled, of = topic?.points.length ?? 0;
    // Like is compared with like: the speaker's own words with their own first time, also from another day, and the example with the example.
    const mine = tries.filter((x) => x.given === sampled), had = topic && !sampled && deck ? result(deck, language, listener, topic.id) : undefined;
    const before: Shot | null = had ? { hard: had.hard ?? (mine.length > 1 ? mine[0].hard : null), took: had.first } : mine.length > 1 ? { hard: mine[0].hard, took: null } : null;
    if (topic && own) change((d) => understood(d, { language, listener, topic: topic.id, of, hard: mine[0].hard, day: today() }, n));
    setEnd({ all: n >= of, own, change: before && { before, now: { hard: mine.at(-1)!.hard, took: helped ? null : n } } });
  };
  const all = <a className="text link" href={`/${id}`}>{t("All lessons")}</a>, more = [...(kept && meets ? ["words" as const] : []), ...(NEXT[listener] ? [NEXT[listener]!] : [])];
  const next = nextLesson(deck, language, listener, topic && lessonAt(listener, topic.id)), learnt = !!topic && !!end?.own && end.all;
  return <main className={`scene on-explain at-${phase}`}>
    <header><button className="back" onClick={phase === "talk" ? () => setPhase("result") : leave} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 className="quiet">{t(topic?.title ?? free.title)}</h1></header>
    <Steps of={["Say it", "See it", "Answer them", "Remember it"]} at={phase === "talk" ? 2 : phase === "checking" ? 1 : phase === "result" ? (tries.length > 1 ? 2 : 1) : tries.length ? 2 : 0} />

    {phase === "agree" && <div className="two"><div>{task}</div><div className="pane">
      <p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>
      {alert}<button className="main" onClick={() => { agree(true); start(); }}>{t("I agree, start talking")}</button></div></div>}

    {phase === "write" && <div className="two"><div>{task}</div><div className="pane">
      <label className="field">{t("Your message")}<textarea lang={tag} rows={5} maxLength={LONGEST} value={draft} onChange={(e) => { setDraft(e.target.value); if (!e.target.value.trim()) setSource(""); }} /></label>
      {sample && !draft.trim() && <button className="text" onClick={trySample}>{t("Fill in an example")}</button>}
      <Fill text={draft} agreed={agreed} onAgree={() => agree(true)} onText={(text, from) => { setDraft(text); if (from) setSource(from); }} />
      <p className="small">{t("The text goes to Sarvam AI. This app does not keep it. Leave out names and anything private.")}</p>
      {alert}<button className="main" disabled={!draft.trim()} onClick={() => checkText()}>{t("Check it")}</button></div></div>}

    {phase === "listening" && <div className="two"><div>{task}
      {hard.some((h) => h.easy) && <p className="kept" lang={tag}>{hard.filter((h) => h.easy).map((h) => <span key={h.from}>{h.easy!.text}</span>)}</p>}</div><div className="pane">
      <div className={`hears hue-${person(who).hue}`}><Listener of={who} mood="listening" /><VoiceGraph stream={mic.current} /></div><TimeLeft ms={TALK_LIMIT_MS} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening… explain it to them")}</p>
      <button className="main" onClick={finish}>{t("Done")}</button></div></div>}
    {phase === "checking" && <div className={`thinking hue-${person(who).hue}`}><Listener of={who} mood="listening" /><p className="hint" aria-live="polite">{t("Looking for hard words…")}</p></div>}

    {phase === "result" && heard && <><div className="two"><div>
      {!heard.words.length ? <p className="lead">{t("No words were heard.")}</p> : <>
        <div className={`reacts hue-${person(who).hue}`}><Listener of={who} mood={moodAt(turned.length, heard.hard.length)} /><div>
          <h2 aria-live="polite">{hard.length ? t("Hard words: {n}", { n: num(hard.length) }) : t("We found no hard words.")}</h2>
          {hard.length > 0 && <p>{t(hard.some((h) => h.easy) ? "Tap an orange word to see the everyday word." : "Words that may be hard for them are marked in orange.")}</p>}</div></div>
        {tries.length > 1 && <ol className="tries">{tries.map((x, i) => <li key={i}><span>{t("Try {n}", { n: num(i + 1) })}</span><i style={{ "--part": x.hard / most } as CSSProperties} /><b>{num(x.hard)}</b></li>)}</ol>}
        <p className="told" lang={tag}><Told {...heard} locked={listener === "customer"} turned={turned} onTurn={(i) => setTurned(turn(turned, i))} /></p>
        {gone.length > 0 && <p className="problem">{t("Numbers from your first try that are missing now: {numbers}", { numbers: gone.join(", ") })}</p>}
        {heard.explained.length > 0 && <p>{t("You explained: {words}", { words: heard.explained.join(", ") })}</p>}
        {topic && heard.points && <section><h2>{t("Did you say it all?")}</h2>
          <ul className="points">{topic.points.map((p, i) => <li key={p}>{heard.points![i]
            ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={t("Said")}><path d="M4 13l5 5L20 6" /></svg>
            : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={t("Not heard")}><path d="M6 6l12 12M18 6L6 18" /></svg>}<span>{t(p)}</span></li>)}</ul></section>}</>}</div><div>
      {heard.words.length > 0 && <>
        {hard.length > 0 && <section><h2>{t(listener === "customer" ? "Keep the word, and add what it means" : "Say this instead")}</h2>
          <ul className="swaps">{hard.map((h) => <li key={h.from}><span lang={tag}>{h.said}</span>
            {h.easy ? <button onClick={() => say(h.easy!.text, language).catch(trouble)} aria-label={t("Hear {word}", { word: h.easy.roman })}><span lang={tag}>{h.easy.text}</span><small>{t(BY[h.by])}</small></button>
              : <em>{t("No safe suggestion. Explain it in your own words.")}</em>}</li>)}</ul></section>}
        {now && hard.length > 0 && wordsFor(listener) && takes(now, LANGUAGES[language].letters) && now.length <= LONGEST && <Clear key={`clear ${now}`} text={now} listener={listener} topic={topic} left={(heard.points ?? []).flatMap((x, i) => (x ? [] : [i]))}
          onSpeak={talk} onUse={(text) => { setTheirs(text.split(/\s+/).join(" ")); setDraft(text); setSource(""); checkText(text); }} />}
        {now && first && first !== now && <Same key={now} before={first} now={now} />}
        {now && !hard.length && now.length <= LONGEST && <Note key={`note ${now}`} text={now} />}
        <p className="small">{t(listener === "grandmother" ? "Suggestions can be wrong. Use the ones that sound right to you." : listener === "customer" ? "Explanations can be wrong, and policies differ. The policy document decides. Amounts, dates and conditions are never changed." : "Suggestions can be wrong. For a real health message, have a health worker check it first. Medicine names and amounts are never changed.")}</p></>}
      {alert}
      <div className="next">{meets ? <button className="main" onClick={() => { setPhase("talk"); window.scrollTo(0, 0); }}>{t("Did they understand?")}</button> : kept > 0 && practise}{again(!meets && !kept)}
        {own ? <button className="text" onClick={leave}>{t("Explain something else")}</button> : all}</div></div></div>
      {heard.words.length > 0 && (tries.length > 1 || !hard.length) && more.length > 0 && <Onward to={more} />}</>}

    {phase === "talk" && heard && <Talk who={who} listener={listener} topic={topic} heard={heard} agreed={agreed} onAgree={() => agree(true)} onEnd={over}>
      {topic && end && <p className="verdict">{t(learnt ? "They understood all of it. You have learned this lesson." : end.own ? "Something is still missing. Say it again, with what you know now." : "This time the app helped you. Now say it in your own words, so that it counts.")}</p>}
      {learnt && next >= 0 ? <><a className="main link" href={lessonOf(LESSONS[next])}>{t("Next lesson")}: {t(LESSONS[next].topic.title)}</a>{kept > 0 && <a className="wide link" href={part("words").href}>{words}</a>}</>
        : topic && !learnt ? <><button className="main" onClick={talk}><span className="with-mic"><MicIcon />{t("Say it again")}</span></button>{kept > 0 && <a className="wide link" href={part("words").href}>{words}</a>}{sampled && again(false)}</>
        : <>{kept > 0 && practise}{again(!kept)}</>}
      {topic && end?.change && <Change title={topic.title} of={topic.points.length} {...end.change} example={sampled} />}
      {topic && end && heard.points && now && now.length <= LONGEST && listener !== "news" && <Real key={now} language={language} listener={listener} topic={topic} said={heard.points} text={now} />}
      {all}</Talk>}
  </main>;
}
