"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { hush, play } from "@/lib/audio";
import { nameIn, LANGUAGES, type Screens } from "@/lib/game/languages";
import { close, openEar, openMic, record, send, untilSaid, type Ear } from "@/lib/game/mic";
import { goes, isTopic, SAYINGS, topicOf, TOPICS, type Saying, type TopicId } from "@/lib/guide/topics";
import { APP_NAME } from "@/lib/brand";
import { fill, loadMessages } from "@/lib/messages";
import { PROBLEMS } from "../game/shared";
import { useSettings } from "../useSettings";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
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
 * The voice agent: a glowing button on every first screen. One tap starts a talk: it greets, listens, answers in the language you speak from
 * the guide's own texts, opens the part you ask for, explains it there, and listens again. A tap on the orb cuts in. The talk ends by itself
 * when nobody speaks, when you say you are done, and as soon as you use the page, so two parts never hold the microphone at once.
 */
export function Guide() {
  const { screens, language, t } = useSettings(), router = useRouter();
  const [open, setOpen] = useState(false), [phase, setPhase] = useState<Phase>("idle"), [heard, setHeard] = useState(""), [reply, setReply] = useState<Reply | null>(null), [problem, setProblem] = useState(""), [small, setSmall] = useState(false);
  const talk = useRef(0), early = useRef(false), off = useRef(() => {}), sheet = useRef<HTMLElement>(null), orb = useRef<HTMLButtonElement>(null);

  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  function stop() { talk.current++; off.current(); off.current = () => {}; hush(); setPhase("idle"); }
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
      ask(true);
    };
    const hidden = () => { if (document.hidden) stop(); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    addEventListener(OPEN, show); addEventListener("keydown", key); document.addEventListener("visibilitychange", hidden);
    return () => { removeEventListener(OPEN, show); removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hidden); };
  }, [screens, language]);
  useEffect(() => {
    if (!open) return;
    sheet.current?.focus();
    const used = (e: MouseEvent) => { const at = e.target as Element; if (!at.closest(".guide") && at.closest("a, button, input, textarea, select, label")) shut(); };
    addEventListener("click", used, true);
    return () => removeEventListener("click", used, true);
  }, [open]);
  // The name beside the button makes room once someone reads on.
  useEffect(() => { const moved = () => setSmall(scrollY > 60); addEventListener("scroll", moved, { passive: true }); return () => removeEventListener("scroll", moved); }, []);
  useEffect(() => () => { talk.current++; off.current(); }, []);

  /** Opens a part of the app without loading the page again, so the talk goes on there. False when the browser has to load it. */
  async function visit(to: string, live: () => boolean) {
    const path = to.split("?")[0];
    if (location.pathname + location.search === to) return true;
    if (location.pathname === path) { location.assign(to); return false; }
    router.push(to);
    for (let n = 0; live() && location.pathname !== path; n++) { if (n > 80) { location.assign(to); return false; } await wait(100); }
    await wait(600); // the page that closes stops its own sounds, and the new one is drawn
    return true;
  }

  async function ask(greet = false) {
    stop(); setProblem("");
    const mine = talk.current, live = () => mine === talk.current;
    let mic: MediaStream | null = null, ear: Ear | null = null, inThis = screens, last: TopicId | "" = "";
    try {
      // A browser may refuse to play the greeting; the talk starts all the same.
      if (greet) await answer("hello", inThis, mine).catch((e) => { if (!/NotAllowed|Abort/.test(e.name)) throw e; });
      if (!live()) return;
      mic = await openMic();
      if (!live()) return close(mic);
      ear = openEar(mic);
      const meter = setInterval(() => orb.current?.style.setProperty("--level", String(Math.min(1, (ear?.level() ?? 0) * 7))), 60);
      off.current = () => { clearInterval(meter); orb.current?.style.removeProperty("--level"); ear?.close(); close(mic); };
      for (let n = 0; live(); n++) {
        setPhase("listening"); early.current = false;
        const take = record(mic), said = await untilSaid(ear, SILENCE_MS, THINK_MS, () => live() && !early.current), audio = await take.stop();
        if (!live()) return;
        if (!said && !early.current) { if (!n) await answer("silent", inThis, mine); break; }
        setPhase("thinking");
        const out: { heard: string; screens: Screens; topic: TopicId | null; go: boolean; bye: boolean } = await send("/guide/ask", { screens: inThis, here: topicOf(location.pathname), last }, audio).catch((e) => { if (e.message === "bad_audio") return { heard: "" } as never; throw e; });
        if (!live()) return;
        if (!out.heard) { await answer("silent", inThis, mine); break; }
        inThis = out.screens; setHeard(out.heard);
        if (out.bye) { await answer("bye", inThis, mine); break; }
        if (out.go && out.topic) { await answer("going", inThis, mine); if (!live() || !await visit(goes(out.topic)!, live) || !live()) return; }
        last = out.topic ?? last;
        await answer(out.topic ?? "lost", inThis, mine);
        await wait(250); // the end of the answer is still in the room
      }
      if (live()) stop();
    } catch (e) { if (live()) { stop(); trouble(e); } else { ear?.close(); close(mic); } }
  }

  if (!open) return <button className="agent" data-small={small || undefined} onClick={openGuide} aria-label={t("Talk to me")}><Orb /><span>{t("Talk to me")}</span></button>;
  const part = reply && isTopic(reply.say) ? goes(reply.say) : undefined, to = part === location.pathname + location.search ? undefined : part;
  const tap = () => { if (phase === "listening") early.current = true; else ask(); }; // while it speaks, a tap cuts in
  return <aside className="guide" ref={sheet} tabIndex={-1} role="dialog" aria-label={t("Voice guide")}>
    <div className="guide-head"><b className="brand">{APP_NAME}</b><button className="text" onClick={shut}>{t("End the talk")}</button></div>
    <button ref={orb} className={`orb-talk is-${phase}`} disabled={phase === "thinking"} onClick={tap}><Orb />
      <span role="status">{t(phase === "listening" ? "Listening… tap when you are done" : phase === "thinking" ? "Thinking…" : phase === "speaking" ? "Tap to cut in" : "Tap to talk")}</span></button>
    <div className="guide-said" aria-live="polite">
      {heard && <p className="small">{t("You said")}: {heard}</p>}
      {reply && <p lang={reply.tag}>{reply.text}</p>}
      {problem && <p className="problem">{t(PROBLEMS[problem])}</p>}
    </div>
    {to && phase !== "thinking" && <a className="text" href={to}>{t("Take me there")}</a>}
    <p className="small">{t("Your voice goes to Sarvam AI to be turned into text. This app does not keep it.")} <a href="/guide">{t("Read the guide")}</a></p>
  </aside>;
}
/** The agent's face: a glowing ball with a voice in it. */
const Orb = () => <i className="orb" aria-hidden="true"><b /><b /><b /><b /></i>;
