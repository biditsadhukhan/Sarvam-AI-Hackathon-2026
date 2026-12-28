"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { LANGUAGES } from "@/lib/game/languages";
import { VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { MicIcon } from "../guide/Guide";
import { useSettings } from "../useSettings";
import { tell, useListen, type Fields } from "./useVoice";

const AGREED = "borno-khata-mirror-agreed"; // the same agreement as everywhere: the same recording, sent to the same place
/** The microphone, with the agreement asked once before it is first used. */
function useMic() {
  const mic = useListen(), [asking, setAsking] = useState(false);
  const agreed = () => { try { return localStorage.getItem(AGREED) === "1"; } catch { return false; } };
  return { ...mic, asking, setAsking, agreed, agree: () => { try { localStorage.setItem(AGREED, "1"); } catch {} setAsking(false); } };
}
const Agree = ({ onYes }: { onYes: () => void }) => { const { t } = useSettings(); return <div className="consent"><p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p><button className="main" onClick={onYes}>{t("I agree, start talking")}</button></div>; };

/** An explanation, with a button to hear it and, where the screens are in English, one to read it in English. */
export function Say({ text, on, onHear, children }: { text: string; on?: boolean; onHear?: () => void; children?: ReactNode }) {
  const { screens, language, t } = useSettings(), [english, setEnglish] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => setEnglish(""), [text]);
  const show = async () => { setBusy(true); try { setEnglish((await (await tell({ step: "english", language, text })).json()).english); } catch { setEnglish("—"); } setBusy(false); };
  return <div className="say" data-on={on || undefined}><p lang={LANGUAGES[language].tag}>{text}</p>{english && <p className="gloss" lang="en">{english}</p>}
    <div className="say-do">{onHear && <button className="plain" onClick={onHear}>{t(on ? "Stop" : "Hear it")}</button>}{screens === "en" && !english && <button className="plain" disabled={busy} onClick={show}>{t("In English")}</button>}{children}</div></div>;
}

export type Asked = { heard: string; say: string; at: { file: number; line: number }[] };
/** A question about the project, spoken or typed. */
export function Ask({ about, onAnswer, onStart }: { about: Fields; onAnswer: (a: Asked) => void; onStart: () => void }) {
  const { language, t } = useSettings(), mic = useMic(), [text, setText] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState("");
  async function send(how: Fields) {
    setBusy(true); setProblem("");
    try { const out: Asked = await (await tell({ ...about, step: "ask", language, ...how })).json(); if (!out.heard) throw new Error("bad_audio"); setText(""); onAnswer(out); }
    catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }
    setBusy(false);
  }
  async function speak() {
    onStart(); setProblem("");
    try { const audio = await mic.listen(); if (audio) await send({ audio }); } catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }
  }
  const type = (e: FormEvent) => { e.preventDefault(); if (text.trim()) { onStart(); send({ text: text.trim() }); } };
  return <section className="ask-code">
    {mic.asking ? <Agree onYes={() => { mic.agree(); speak(); }} /> : mic.stream ? <><VoiceGraph stream={mic.stream} /><button className="main" onClick={mic.done}>{t("Done")}</button></>
      : <form onSubmit={type}><button type="button" className="mic" disabled={busy} onClick={() => (mic.agreed() ? speak() : mic.setAsking(true))} aria-label={t("Ask out loud")} title={t("Ask out loud")}><MicIcon /></button>
        <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder={t("Ask about this code")} aria-label={t("Ask about this code")} /><button className="send" disabled={busy || !text.trim()}>{t(busy ? "Thinking…" : "Ask")}</button></form>}
    <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div></section>;
}

/** The other way round: the learner explains the file, and sees which of its three main points came across. */
export function SayBack({ points, onStart }: { points: string[]; onStart: () => void }) {
  const { language, t, num } = useSettings(), mic = useMic(), tag = LANGUAGES[language].tag;
  const [writing, setWriting] = useState(false), [text, setText] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [out, setOut] = useState<{ heard: string; right: boolean[] } | null>(null);
  async function send(how: Fields) {
    setBusy(true); setProblem("");
    try { const got = await (await tell({ step: "check", language, points: JSON.stringify(points), ...how })).json(); if (!got.heard) throw new Error("bad_audio"); setOut(got); setWriting(false); }
    catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }
    setBusy(false);
  }
  async function speak() { onStart(); setProblem(""); setWriting(false); try { const audio = await mic.listen(2800); if (audio) await send({ audio }); } catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); } }
  const n = out?.right.filter(Boolean).length ?? 0;
  return <section className="say-back"><h2>{t("Now you explain it")}</h2>
    {out ? <><p>{t("You explained {n} of {all}", { n: num(n), all: num(points.length) })}</p><ul className="points">{points.map((p, i) => <li key={p}>{out.right[i]
        ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={t("Said")}><path d="M4 13l5 5L20 6" /></svg> : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={t("Not heard")}><path d="M6 6l12 12M18 6L6 18" /></svg>}<span lang={tag}>{p}</span></li>)}</ul></>
      : <p>{t("Say in your own words what this file does. What you can explain, you have understood.")}</p>}
    {mic.asking ? <Agree onYes={() => { mic.agree(); speak(); }} /> : mic.stream ? <><VoiceGraph stream={mic.stream} /><button className="main" onClick={mic.done}>{t("Done")}</button></>
      : writing ? <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send({ text: text.trim() }); }}><label className="field">{t("Your answer")}<textarea rows={3} maxLength={800} lang={tag} value={text} onChange={(e) => setText(e.target.value)} autoFocus /></label><button className="main" disabled={busy || !text.trim()}>{t("Check it")}</button></form>
      : <div className="next"><button className="main" disabled={busy} onClick={() => (mic.agreed() ? speak() : mic.setAsking(true))}><span className="with-mic"><MicIcon />{t(busy ? "Checking…" : out ? "Say it again" : "Start talking")}</span></button><button className="text" disabled={busy} onClick={() => setWriting(true)}>{t("Write it instead")}</button></div>}
    <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div></section>;
}
