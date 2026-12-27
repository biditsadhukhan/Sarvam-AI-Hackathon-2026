"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { hush, say } from "@/lib/audio";
import type { Heard } from "@/lib/explain/ask";
import { BY, lost, once, type Hard, type Listener } from "@/lib/explain/find";
import { gaps, talks } from "@/lib/explain/gaps";
import { example, lessonAt, LESSONS, topic as find, topicsFor } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import { LONGEST } from "@/lib/message/text";
import { addFirst, keep, understood } from "@/lib/practice/deck";
import { today } from "@/lib/store";
import { TimeLeft, VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { MicIcon } from "../guide/Guide";
import { Fill } from "../message/Fill";
import { Same } from "../message/Same";
import { Onward } from "../Onward";
import { homeOf, isPerson, lessonOf, part, person, type Person } from "../places";
import { change, useDeck } from "../practice/useDeck";
import { Steps } from "../Steps";
import { useSettings } from "../useSettings";
import { Home } from "./Home";
import { Lesson, nextLesson } from "./Lesson";
import { Note } from "./Note";
import { Talk } from "./Talk";
import { Tour } from "./Tour";

const AGREED = "borno-khata-mirror-agreed"; // the same agreement as the mirror's: the same recording, sent to the same place
const NEXT = { patient: "health", grandmother: "challenge", customer: "mirror", news: "mirror" } as const satisfies Record<Listener, string>;

type Phase = "ready" | "agree" | "write" | "listening" | "checking" | "result" | "talk";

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

/** The first page, until there is someone to talk to: `/?to=patient&lesson=bp` for a lesson, `/?to=patient` for something of your own. After that, the app's one path: say it, see the words they may miss, ask what they understood, answer their questions, and remember the easier words. */
export function Explain() {
  const { language, t, num } = useSettings();
  const [phase, setPhase] = useState<Phase>("ready"), query = useSearchParams(), to = query.get("to"), lesson = query.get("lesson") ?? "", [deck] = useDeck();
  const [who, setWho] = useState<Person>("patient");
  const [about, setAbout] = useState<string>(person("patient").first); // a topic, a part of the app, or "" for something else
  const listener = person(who).listener ?? "patient";
  const [agreed, setAgreed] = useState(false);
  const [draft, setDraft] = useState("");
  const [source, setSource] = useState(""); // the English that the draft was translated from
  const [written, setWritten] = useState(false); // whether the last message was typed
  const [heard, setHeard] = useState<Heard | null>(null);
  const [tries, setTries] = useState<{ text: string; hard: number }[]>([]); // each try at this message, first to last
  const [kept, setKept] = useState(0); // how many words of the first try went to practice
  const [end, setEnd] = useState<{ all: boolean; own: boolean } | null>(null); // how the talk went: whether everything came across, and whether the speaker did it alone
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

  useEffect(() => { if (isPerson(to)) { setWho(to); setAbout(find(lesson, person(to).listener ?? "patient") ? lesson : person(to).first); } }, [to, lesson]);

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
      if (out.words.length && !tries.length) store(out, typed);
      if (out.words.length) setTries((all) => [...all, { text: out.words.join(" "), hard: once(out.hard).length }]);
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
  function leave() { shut(); setProblem(""); setHeard(null); setTries([]); setKept(0); setEnd(null); setPhase("ready"); }
  const talk = () => { setProblem(""); setEnd(null); if (agreed) start(); else { setPhase("agree"); window.scrollTo(0, 0); }; };
  const agree = (yes: boolean) => { setAgreed(yes); try { localStorage.setItem(AGREED, yes ? "1" : "0"); } catch {} };

  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem] ?? PROBLEMS.other)}</p>}</div>;
  const task = <div className="ask"><p className="said">{topic ? t(topic.title) : t("Explain it the way you would to them.")}</p>
    {topic && <><p>{t("Say these in your own words:")}</p><ul className="points">{topic.points.map((p) => <li key={p}><span aria-hidden="true">·</span>{t(p)}</li>)}</ul></>}</div>;

  /** The example is about the first topic, so that its points can be ticked off. */
  const trySample = () => { setAbout(topicsFor(listener)[0].id); setDraft(sample!.formal); setSource(""); setProblem(""); setPhase("write"); };
  const choose = (p: Person) => { setWho(p); setAbout(person(p).first); setProblem(""); history.replaceState(null, "", homeOf(p)); }; // so that coming back finds the same person

  if (phase === "ready" && !isPerson(to)) return <Tour />;
  const doors = { alert, agreed, onTalk: talk, onWrite: () => { setProblem(""); setPhase("write"); }, onSample: sample && (!topic || topic.id === topicsFor(listener)[0].id) ? trySample : undefined, onForget: () => agree(false) };
  const number = isPerson(to) ? lessonAt(person(to).listener ?? "news", lesson) : -1;
  if (phase === "ready" && number >= 0) return <Lesson at={number} {...doors} />;
  if (phase === "ready") return <Home who={who} about={about} onWho={choose} onAbout={setAbout} {...doors} />;

  const gone = heard && tries.length > 1 ? lost(tries[0].text, heard.words.join(" ")) : [];
  const hard = heard ? once(heard.hard) : [], most = Math.max(1, ...tries.map((x) => x.hard));
  const fromSample = written && !!sample && draft === sample.formal; // the simple one is ready, for whoever has no keyboard for the language
  const now = tries.at(-1)?.text, first = (written && source) || tries[0]?.text;
  const sampled = written && !!sample && (fromSample || draft === sample.simple); // the app said it, not the speaker
  const meets = !!heard?.words.length && talks(listener); // someone who can answer back
  const words = kept === 1 ? t("Practise 1 word") : t("Practise {n} words", { n: num(kept) });
  const practise = <a className="main link" href={part("words").href}>{words}</a>;
  /** Another try at the whole message. */
  const again = (main: boolean) => <button className={main ? "main" : "text"} onClick={!written ? talk : fromSample ? () => { setDraft(sample!.simple); checkText(sample!.simple); } : () => setPhase("write")}>{t(!written ? "Say it again" : fromSample ? "See it said simply" : "Change it and check again")}</button>;
  /** The talk is over. What came across counts for the lesson only when the speaker did it alone. */
  const over = (n: number, helped: boolean) => {
    const own = !helped && !sampled, of = topic?.points.length ?? 0;
    if (topic && own) change((d) => understood(d, { language, listener, topic: topic.id, of, day: today() }, n));
    setEnd({ all: n >= of, own });
  };
  const next = nextLesson(deck, language, topic && lessonAt(listener, topic.id)), learnt = !!topic && !!end?.own && end.all;
  return <main className={`scene on-explain at-${phase}`}>
    <header><button className="back" onClick={phase === "talk" ? () => setPhase("result") : leave} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 className="quiet">{t(person(who).title)}</h1></header>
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
      <VoiceGraph stream={mic.current} /><TimeLeft ms={TALK_LIMIT_MS} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening… explain it to them")}</p>
      <button className="main" onClick={finish}>{t("Done")}</button></div></div>}
    {phase === "checking" && <p className="hint" aria-live="polite">{t("Looking for hard words…")}</p>}

    {phase === "result" && heard && <><div className="two"><div>
      {!heard.words.length ? <p className="lead">{t("No words were heard.")}</p> : <>
        <h2 aria-live="polite">{hard.length ? t("Hard words: {n}", { n: num(hard.length) }) : t("We found no hard words.")}</h2>
        {hard.length > 0 && <p className="small">{t("Words that may be hard for them are marked in orange.")}</p>}
        {tries.length > 1 && <ol className="tries">{tries.map((x, i) => <li key={i}><span>{t("Try {n}", { n: num(i + 1) })}</span><i style={{ "--part": x.hard / most } as CSSProperties} /><b>{num(x.hard)}</b></li>)}</ol>}
        <p className="told" lang={tag}><Told {...heard} locked={listener === "customer"} /></p>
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
        {now && first && first !== now && <Same key={now} before={first} now={now} />}
        {now && !hard.length && now.length <= LONGEST && <Note key={`note ${now}`} text={now} />}
        <p className="small">{t(listener === "grandmother" ? "Suggestions can be wrong. Use the ones that sound right to you." : listener === "customer" ? "Explanations can be wrong, and policies differ. The policy document decides. Amounts, dates and conditions are never changed." : "Suggestions can be wrong. For a real health message, have a health worker check it first. Medicine names and amounts are never changed.")}</p></>}
      {alert}
      <div className="next">{meets ? <button className="main" onClick={() => { setPhase("talk"); window.scrollTo(0, 0); }}>{t("Did they understand?")}</button> : kept > 0 && practise}{again(!meets && !kept)}
        <button className="text" onClick={leave}>{t("Explain something else")}</button></div></div></div>
      {heard.words.length > 0 && (tries.length > 1 || !hard.length) && <Onward to={kept && meets ? ["words", NEXT[listener]] : NEXT[listener]} />}</>}

    {phase === "talk" && heard && <Talk who={who} listener={listener} topic={topic} heard={heard} agreed={agreed} onAgree={() => agree(true)} onEnd={over}>
      {topic && end && <p className="verdict">{t(learnt ? "They understood all of it. You have learned this lesson." : end.own ? "Something is still missing. Say it again, with what you know now." : "This time the app helped you. Now say it in your own words, so that it counts.")}</p>}
      {learnt && next >= 0 ? <><a className="main link" href={lessonOf(LESSONS[next])}>{t("Next lesson")}: {t(LESSONS[next].topic.title)}</a>{kept > 0 && <a className="wide link" href={part("words").href}>{words}</a>}</>
        : topic && !learnt ? <><button className="main" onClick={talk}><span className="with-mic"><MicIcon />{t("Say it again")}</span></button>{kept > 0 && <a className="wide link" href={part("words").href}>{words}</a>}{sampled && again(false)}</>
        : <>{kept > 0 && practise}{again(!kept)}</>}
      <a className="text link" href="/#lessons">{t("All lessons")}</a></Talk>}
  </main>;
}
