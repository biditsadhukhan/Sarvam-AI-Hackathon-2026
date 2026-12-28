"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { hush, play } from "@/lib/audio";
import type { Heard } from "@/lib/explain/ask";
import { BY, once, type Listener } from "@/lib/explain/find";
import { gaps, took, type Gap, type Verdict } from "@/lib/explain/gaps";
import { SAY_BACK, type Topic } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openEar, openMic, record, untilSaid, type Ear } from "@/lib/game/mic";
import type { Text } from "@/lib/messages";
import { VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { Ending } from "./Stage";
import { follow } from "../follow";
import { MicIcon } from "../guide/Guide";
import { person, PersonIcon, type Person } from "../places";
import { Listener as Face, type Mood } from "../Listener";
import { useSettings } from "../useSettings";
import "./talk.css";

type Said = { say: string; audio: string | null; english?: string | null };
type Turn = { me?: boolean; text: string; english?: string | null; audio?: string | null; note?: Text; warn?: boolean; mood?: Mood };
type Phase = "waiting" | "nod" | "yours" | "agree" | "listening" | "writing" | "end" | "stuck";
const TRIES = 2, SILENCE_MS = 12_000, PAUSE_MS = 1_800;

/**
 * The listener talks back. First she only nods, as nearly everyone does, and the speaker has to ask what she understood. Then she asks out loud about a word she did not know or a point that was left out, the speaker answers, and at the end she
 * says what she understood. That shows more than a list of hard words does: whether the speaker can put it right when someone does not follow.
 */
export function Talk({ who, listener, topic, heard, agreed, onAgree, onEnd, children }: { who: Person; listener: Listener; topic?: Topic; heard: Heard; agreed: boolean; onAgree: () => void; /** How many points came across, and whether the app gave any of the answers. */ onEnd: (points: number, helped: boolean) => void; /** What to do next, shown at the end. */ children: ReactNode }) {
  const { screens, language, t, num } = useSettings(), tag = LANGUAGES[language].tag, said = heard.words.join(" ");
  const [asks] = useState(() => gaps(heard)), [at, setAt] = useState(0), [tries, setTries] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]), [phase, setPhase] = useState<Phase>("waiting"), [problem, setProblem] = useState("");
  const [cleared, setCleared] = useState<Gap[]>([]), [help, setHelp] = useState<string | null>(null), [draft, setDraft] = useState(""), [stream, setStream] = useState<MediaStream | null>(null);
  const live = useRef(true), early = useRef(false), asked = useRef(""), retry = useRef(() => {}), off = useRef(() => {}), list = useRef<HTMLOListElement>(null), end = useRef<HTMLDivElement>(null), result = useRef<HTMLDivElement>(null), ready = useRef(new Map<number, Promise<Said & { help: string | null }>>());

  async function post<T>(fields: Record<string, string>, audio?: Blob): Promise<T> {
    const form = new FormData();
    for (const [k, v] of Object.entries({ language, listener, topic: topic?.id ?? "", said, ...fields })) form.set(k, v);
    if (audio) form.set("audio", audio, "say");
    const res = await fetch("/explain/talk", { method: "POST", body: form }).catch(() => { throw new Error("offline"); }), out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error ?? "other");
    return out;
  }
  /** Asks for a question once, and early, so that the talk does not stall between two of them. */
  function get(i: number) {
    if (!ready.current.has(i)) { const made = post<Said & { help: string | null }>({ step: "ask", gap: JSON.stringify(asks[i]) }); made.catch(() => ready.current.delete(i)); ready.current.set(i, made); }
    return ready.current.get(i)!;
  }
  const hers = (out: Said, mood: Mood): Turn => ({ mood, text: out.say, audio: out.audio, english: out.english });
  const add = (turn: Turn) => setTurns((all) => [...all, turn]);
  const hear = (audio?: string | null) => (audio ? play(`data:audio/mpeg;base64,${audio}`).catch(() => {}) : Promise.resolve()); // a browser may refuse to play: the words are there to read
  /** Runs one step. When it fails, the same step can be tried again. */
  async function step(run: () => Promise<void>, back: Phase = "stuck") {
    setProblem(""); setPhase("waiting"); retry.current = () => { step(run, back); };
    try { await run(); } catch (e) { const m = (e as Error).message; if (live.current) { setProblem(PROBLEMS[m] ? m : "other"); setPhase(back); } }
  }

  const ask = (i: number, done: Gap[]) => step(async () => {
    if (i >= asks.length) return finish(done);
    const out = await get(i);
    if (!live.current) return;
    if (asks[i + 1]) get(i + 1).catch(() => {});
    asked.current = out.say; setAt(i); setTries(0); setHelp(out.help); setDraft(""); add(hers(out, "puzzled")); setPhase("yours"); hear(out.audio);
  });
  /** The first question is made while she nods, so that it is there when it is asked for. */
  const nod = () => step(async () => {
    if (asks.length) get(0).catch(() => {});
    const out = await post<Said>({ step: "nod" });
    if (!live.current) return;
    add(hers(out, "glad")); setPhase("nod"); hear(out.audio);
  });
  const askBack = () => { hush(); add({ me: true, text: SAY_BACK[language], english: "I want to be sure that I explained it well. What did you understand?" }); ask(0, []); };
  const mine = useRef<string[]>([]), helped = useRef(false);
  async function finish(done: Gap[]) {
    const words = asks.flatMap((g) => ("word" in g && !done.includes(g) ? [g.word] : []));
    const out = await post<Said>({ step: "back", said: [said, ...mine.current].join(" ").slice(0, 1500), unclear: JSON.stringify(words), ...(topic && heard.points ? { points: JSON.stringify(took(topic, heard.points, done)) } : {}) });
    if (!live.current) return;
    if (out.say) add(hers(out, done.length < asks.length ? "puzzled" : "glad"));
    onEnd(topic && heard.points ? took(topic, heard.points, done).filter(Boolean).length : 0, helped.current);
    setPhase("end"); hear(out.audio);
  }
  const answer = (how: { text: string; ai?: boolean } | { audio: Blob }) => step(async () => {
    hush();
    const out = await post<Said & { heard: string; heardEnglish?: string | null; verdict?: Verdict }>({ step: "answer", gap: JSON.stringify(asks[at]), asked: asked.current, ..."text" in how ? { text: how.text } : {} }, "audio" in how ? how.audio : undefined);
    if (!live.current) return;
    if (!out.heard) throw new Error("bad_audio");
    if (out.verdict === "clear") mine.current.push(out.heard);
    if ("text" in how && how.ai) helped.current = true;
    const clear = out.verdict === "clear", last = tries + 1 >= TRIES, done = clear ? [...cleared, asks[at]] : cleared;
    add({ me: true, text: out.heard, english: out.heardEnglish, ...("text" in how && how.ai && { note: BY.ai }), ...(out.verdict === "wrong" && { note: "This says the opposite of what they need to know.", warn: true }) });
    add(hers(out, clear ? "glad" : "puzzled")); setCleared(done); setDraft("");
    if (!clear && !last) { asked.current = out.say; setTries(tries + 1); setPhase("yours"); hear(out.audio); return; }
    if (asks[at + 1]) get(at + 1).catch(() => {});
    await hear(out.audio);
    if (live.current) ask(at + 1, done);
  }, "yours");

  async function listen(yes = agreed) {
    if (!yes) return setPhase("agree");
    hush(); off.current(); setProblem("");
    let mic: MediaStream | null = null, ear: Ear | null = null, gone = false;
    try {
      mic = await openMic();
      if (!live.current) return close(mic);
      ear = openEar(mic); early.current = false;
      off.current = () => { gone = true; ear?.close(); close(mic); setStream(null); };
      setStream(mic); setPhase("listening");
      const take = record(mic), spoke = await untilSaid(ear, SILENCE_MS, PAUSE_MS, () => live.current && !gone && !early.current), audio = await take.stop();
      if (!live.current || gone) return;
      off.current();
      if (spoke || early.current) answer({ audio }); else { setProblem("bad_audio"); setPhase("yours"); }
    } catch (e) { off.current(); const m = (e as Error).message; if (live.current) { setProblem(PROBLEMS[m] ? m : "other"); setPhase("yours"); } }
  }

  useEffect(() => {
    live.current = true;
    nod();
    const hidden = () => { if (document.hidden) { hush(); off.current(); setPhase((p) => (p === "listening" ? "yours" : p)); } }; // the microphone never stays on behind another app
    document.addEventListener("visibilitychange", hidden);
    return () => { live.current = false; document.removeEventListener("visibilitychange", hidden); off.current(); hush(); };
  }, []);
  useEffect(() => { if (turns.length > 1 || phase === "listening") phase === "end" ? follow(list.current, result.current, "start") : follow(list.current, end.current); }, [turns, phase]);

  const points = topic && heard.points ? took(topic, heard.points, cleared) : null, last = turns.findLastIndex((x) => !x.me), silent = once(heard.hard).filter((h) => !asks.some((g) => "word" in g && g.word === h.said));
  return <section className={`meet hue-${person(who).hue}`}>
    <ol ref={list} aria-live="polite">{turns.map((x, i) => <li key={i} className={x.me ? "me" : i === last && phase !== "waiting" ? "them now" : "them"}>
      {!x.me && (i === last && phase !== "waiting" ? <span className="portrait"><Face of={who} mood={phase === "listening" ? "listening" : x.mood!} nods={phase === "nod"} /></span> : <PersonIcon of={who} />)}
      <div><p lang={tag}>{x.text}</p>{screens === "en" && x.english && <p className="gloss" lang="en">{x.english}</p>}
        {x.audio && <button className="plain" onClick={() => hear(x.audio)}>{t("Hear it again")}</button>}
        {x.note && <small className={x.warn ? "warn" : undefined}>{t(x.note)}</small>}</div></li>)}
      {phase === "waiting" && <li className="them now waits"><span className="portrait"><Face of={who} mood="listening" /></span><div><p aria-label={t("They are thinking…")}><i /><i /><i /></p></div></li>}</ol>

    {phase === "end" && <div className="took" ref={result}>
      {points && <Ending lesson={topic!.id} points={points} />}
      {points && <><h2>{t("What they took away")}: {num(points.filter(Boolean).length)}/{num(points.length)}</h2><ul className="points">{topic!.points.map((p, i) => <li key={p}>{points[i]
        ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={t("Understood")}><path d="M4 13l5 5L20 6" /></svg>
        : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={t("Not understood")}><path d="M6 6l12 12M18 6L6 18" /></svg>}<span>{t(p)}</span></li>)}</ul></>}
      {silent.length > 0 && <p>{t("They did not ask about these hard words. Real people often stay silent too:")} <b lang={tag}>{silent.map((h) => h.said).join(", ")}</b></p>}
      <p className="small">{t("AI plays this person. A real one may understand more, or less.")}</p>
      <div className="next">{children}</div></div>}

    <div className="desk" ref={end}>
      {phase === "nod" && <><h2>{t("They nodded. But did they understand?")}</h2><p>{t("Many people say yes to be polite. So do not ask “Did you understand?”. Ask them to say it back.")}</p></>}
      {phase === "listening" && <><VoiceGraph stream={stream} /><p className="hint" aria-live="polite"><span className="dot" />{t("Listening… answer them")}</p></>}
      {phase === "agree" && <p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>}
      {phase === "writing" && <label className="field">{t("Your answer")}<textarea lang={tag} rows={2} maxLength={400} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus /></label>}
      <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
      {phase === "listening" && <button className="main" onClick={() => { early.current = true; }}>{t("Done")}</button>}
      {phase === "nod" && <button className="main" onClick={askBack}>{t("Ask what they understood")}</button>}
      {phase === "agree" && <button className="main" onClick={() => { onAgree(); listen(true); }}>{t("I agree, start talking")}</button>}
      {phase === "writing" && <button className="main" disabled={!draft.trim()} onClick={() => answer({ text: draft.trim() })}>{t("Answer")}</button>}
      {phase === "stuck" && <button className="main" onClick={() => retry.current()}>{t("Try again")}</button>}
      {phase === "yours" && <button className="main" onClick={() => listen()}><span className="with-mic"><MicIcon />{t("Answer out loud")}</span></button>}
      {(phase === "yours" || phase === "writing" || phase === "agree") && <div className="ways">
        {phase !== "writing" && <button className="text" onClick={() => { hush(); setPhase("writing"); }}>{t("Write the answer")}</button>}
        {help && tries === 0 && <button className="text" onClick={() => answer({ text: help, ai: true })}>{t("Give me an answer")}</button>}
        <button className="text" onClick={() => { hush(); ask(at + 1, cleared); }}>{t("Skip this question")}</button></div>}
    </div></section>;
}
