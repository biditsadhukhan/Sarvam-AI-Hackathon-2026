"use client";
import { useEffect, useRef, useState } from "react";
import { hush, play } from "@/lib/audio";
import { nameIn, LANGUAGES, type Screens } from "@/lib/game/languages";
import { close, openEar, openMic, record, send, untilSaid, type Ear } from "@/lib/game/mic";
import { goes, isTopic, SAYINGS, topicOf, TOPICS, type Saying, type TopicId } from "@/lib/guide/topics";
import { fill, loadMessages } from "@/lib/messages";
import { VoiceGraph } from "../game/Scene";
import { PROBLEMS } from "../game/shared";
import { useSettings } from "../useSettings";

const OPEN = "akshara-guide", SILENCE_MS = 8_000, THINK_MS = 1_300;
export const openGuide = () => { dispatchEvent(new Event(OPEN)); };
export const MicIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;

/** One text of the guide, out loud, in the language it answers in. */
export const tell = (say: TopicId | Saying, screens: Screens, language: string) => play(async () => {
  const res = await fetch("/guide/say", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ say, screens, language }) }).catch(() => { throw new Error("offline"); });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "other");
  return URL.createObjectURL(await res.blob());
});

type Reply = { say: TopicId | Saying; text: string; tag: string };
type Phase = "idle" | "speaking" | "listening" | "thinking";

/**
 * The voice guide: a small sheet over any page. You ask in any of the languages, it answers in the same one from the guide's own texts, opens
 * the part you asked for, and listens once more after an answer. The microphone is on only between "Ask out loud" and the end of the talk.
 */
export function Guide() {
  const { screens, language, t } = useSettings();
  const [open, setOpen] = useState(false), [phase, setPhase] = useState<Phase>("idle"), [heard, setHeard] = useState(""), [reply, setReply] = useState<Reply | null>(null), [problem, setProblem] = useState(""), [stream, setStream] = useState<MediaStream | null>(null);
  const talk = useRef(0), early = useRef(false), off = useRef(() => {}), sheet = useRef<HTMLElement>(null);

  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  function stop() { talk.current++; off.current(); off.current = () => {}; hush(); setStream(null); setPhase("idle"); }
  function shut() { stop(); setOpen(false); }
  async function answer(say: TopicId | Saying, inThis: Screens, mine: number) {
    const messages = await loadMessages(inThis), text = isTopic(say) ? TOPICS[say].body : SAYINGS[say];
    if (mine !== talk.current) return;
    setReply({ say, text: fill(messages[text] ?? text, { language: nameIn(inThis, language) }), tag: inThis === "en" ? "en" : LANGUAGES[inThis].tag });
    setPhase("speaking");
    await tell(say, inThis, language);
  }

  useEffect(() => {
    const show = () => {
      stop(); setHeard(""); setProblem(""); setReply(null); setOpen(true);
      const mine = talk.current;
      answer("hello", screens, mine).catch((e) => { if (!/NotAllowed|Abort/.test(e.name) && mine === talk.current) trouble(e); }).finally(() => { if (mine === talk.current) setPhase("idle"); });
    };
    const hidden = () => { if (document.hidden) stop(); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    addEventListener(OPEN, show); addEventListener("keydown", key); document.addEventListener("visibilitychange", hidden);
    return () => { removeEventListener(OPEN, show); removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hidden); };
  }, [screens, language]);
  useEffect(() => { if (open) sheet.current?.focus(); }, [open]);
  useEffect(() => () => { talk.current++; off.current(); }, []);

  async function ask() {
    stop(); setProblem("");
    const mine = talk.current, live = () => mine === talk.current;
    let mic: MediaStream | null = null, ear: Ear | null = null, inThis = screens;
    try {
      mic = await openMic();
      if (!live()) return close(mic);
      ear = openEar(mic); setStream(mic);
      off.current = () => { ear?.close(); close(mic); };
      for (let n = 0; live(); n++) {
        setPhase("listening"); early.current = false;
        const take = record(mic), said = await untilSaid(ear, SILENCE_MS, THINK_MS, () => live() && !early.current), audio = await take.stop();
        if (!live()) return;
        if (!said && !early.current) { if (!n) await answer("silent", inThis, mine); break; }
        setPhase("thinking");
        const out = await send("/guide/ask", { screens: inThis, here: topicOf(location.pathname) }, audio).catch((e) => { if (e.message === "bad_audio") return { heard: "" }; throw e; });
        if (!live()) return;
        if (!out.heard) { await answer("silent", inThis, mine); break; }
        inThis = out.screens; setHeard(out.heard);
        if (out.go) { await answer("going", inThis, mine); if (live()) { off.current(); location.assign(goes(out.topic)!); } break; }
        await answer(out.topic ?? "lost", inThis, mine);
        await new Promise((r) => setTimeout(r, 250)); // the end of the answer is still in the room
      }
      if (live()) stop();
    } catch (e) { if (live()) { stop(); trouble(e); } else { ear?.close(); close(mic); } }
  }

  if (!open) return null;
  const to = reply && isTopic(reply.say) ? goes(reply.say) : undefined;
  return <aside className="guide" ref={sheet} tabIndex={-1} role="dialog" aria-label={t("Voice guide")}>
    <div className="guide-head"><b>{t("Voice guide")}</b><button className="text" onClick={shut}>{t("Close")}</button></div>
    <div className="guide-said" aria-live="polite">
      {heard && <p className="small">{t("You said")}: {heard}</p>}
      {reply && <p lang={reply.tag}>{reply.text}</p>}
      {problem && <p className="problem">{t(PROBLEMS[problem])}</p>}
    </div>
    {to && phase !== "thinking" && <a className="text" href={to}>{t("Take me there")}</a>}
    {phase === "listening" && <VoiceGraph stream={stream} />}
    {phase === "listening" ? <button className="main" onClick={() => { early.current = true; }}><span><span className="dot" />{t("Listening… tap when you are done")}</span></button>
      : <button className="main" disabled={phase === "thinking"} onClick={ask}><span className="with-mic"><MicIcon />{phase === "thinking" ? t("Thinking…") : t("Ask out loud")}</span></button>}
    <p className="small">{t("Your voice goes to Sarvam AI to be turned into text. This app does not keep it.")} <a href="/guide">{t("Read the guide")}</a></p>
  </aside>;
}
