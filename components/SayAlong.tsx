"use client";
import { useEffect, useRef, useState } from "react";
import { hush, say } from "@/lib/audio";
import type { Language } from "@/lib/game/languages";
import { close, openEar, openMic, record, send, untilSaid, type Ear } from "@/lib/game/mic";
import type { Say } from "@/lib/game/repeat";
import { VoiceGraph } from "./game/Scene";
import { PROBLEMS, type T } from "./game/shared";

type Phase = "idle" | "playing" | "listening" | "checking" | "right";
const AGREED = "borno-khata-mic-ok", TRIES = 3;
const LIMIT = { letter: 6_000, word: 6_000, line: 12_000 }, PAUSE = { letter: 900, word: 900, line: 1_400 };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Plays what is on screen, then there are two ways on: the Next button, or saying it. With the microphone on, it listens after each
 * playback and calls `onNext` once the learner has said it. The parent raises `cue` to play it again.
 */
export function SayAlong({ item, language, t, cue, onAgain, onNext }: { item: Say; language: Language; t: T; cue: number; onAgain: () => void; onNext: () => void }) {
  const [on, setOn] = useState(false);
  const [asking, setAsking] = useState(false);
  const [opening, setOpening] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState<string | null>(null); // what was heard when it was not a match
  const [quiet, setQuiet] = useState(false);
  const [problem, setProblem] = useState("");
  const mic = useRef<MediaStream | null>(null);
  const ear = useRef<Ear | null>(null);
  const here = useRef(true);
  const last = useRef({ key: "", on: false });
  const next = useRef(onNext);
  next.current = onNext;

  function off() {
    ear.current?.close(); ear.current = null;
    close(mic.current); mic.current = null;
    setOn(false);
  }
  useEffect(() => {
    here.current = true;
    const hidden = () => { if (document.hidden) { off(); hush(); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { here.current = false; document.removeEventListener("visibilitychange", hidden); off(); };
  }, []);

  useEffect(() => {
    // Turning the microphone off is not a reason to play it again, and what was heard should stay on screen.
    const key = `${language} ${item.id} ${cue}`, stopped = last.current.key === key && last.current.on && !on;
    last.current = { key, on };
    if (stopped) { setPhase("idle"); return; }
    let live = true, take: ReturnType<typeof record> | null = null;
    const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : m === "Failed to fetch" ? "offline" : "other"); };
    const play = async () => {
      setPhase("playing");
      // A phone may refuse to play before the first tap. That is no problem to report: the text is there and the button works.
      try { await say(item.text, language); } catch (e) { if (live && !/NotAllowed|Abort/.test((e as Error).name)) trouble(e); }
    };
    async function run() {
      setHeard(null); setProblem(""); setQuiet(false);
      await play();
      for (let n = 1; live && on && mic.current && ear.current; n++) {
        await wait(250); // the end of the playback is still in the room
        if (!live) return;
        setPhase("listening");
        take = record(mic.current);
        const said = await untilSaid(ear.current, LIMIT[item.kind], PAUSE[item.kind], () => live);
        const audio = await take.stop();
        if (!live) return;
        if (!said) { setQuiet(true); off(); break; }
        setPhase("checking");
        const out = await send("/api/say", { language, kind: item.kind, form: item.forms }, audio);
        if (!live) return;
        if (out.right) { setPhase("right"); await wait(1000); if (live) next.current(); return; }
        setHeard(String(out.transcript).replace(/[\s।.!?]+$/, ""));
        if (n === TRIES) { off(); break; }
        await wait(1200);
        if (live) await play();
      }
      if (live) setPhase("idle");
    }
    run().catch((e) => { if (live) { trouble(e); setPhase("idle"); off(); } });
    return () => { live = false; take?.stop(); hush(); };
  }, [item.id, language, on, cue]);

  async function turnOn() {
    setProblem(""); setAsking(false); setOpening(true); hush();
    try {
      const stream = await openMic();
      if (!here.current) return close(stream);
      mic.current = stream; ear.current = openEar(stream);
      setOn(true);
    } catch { off(); setProblem("no_mic"); }
    setOpening(false);
  }
  function tapMic() {
    if (on) return off();
    let agreed = false;
    try { agreed = localStorage.getItem(AGREED) === "1"; } catch {}
    if (agreed) turnOn(); else setAsking(true);
  }
  function agree() { try { localStorage.setItem(AGREED, "1"); } catch {} turnOn(); }

  const missed = heard !== null && <>{t("শুনেছি", "Heard")}: {heard || t("কিছু না", "nothing")}. {on ? t("আবার শুনে বলুন।", "Listen and try again.") : t("আবার চেষ্টা করুন, বা পরেরটায় যান।", "Try again, or go to the next one.")}</>;
  const status = phase === "right" ? t("ঠিক বলেছেন!", "That's it!")
    : phase === "listening" ? <span><span className="dot" />{t("শুনছি… এবার আপনি বলুন", "Listening… your turn to say it")}</span>
    : phase === "checking" ? t("মিলিয়ে দেখছি…", "Checking…")
    : missed || (quiet && !on ? t("কিছু শোনা যায়নি, তাই মাইক বন্ধ করেছি।", "Nothing was heard, so the mic is off.") : on ? t("আগে শুনুন, তারপর বলুন", "Listen first, then say it") : "");
  return <div className="along">
    {on && <VoiceGraph stream={mic.current} />}
    <div className={`status ${phase === "right" ? "right" : ""}`} aria-live="polite">{status}</div>
    <div role="alert">{problem && <p className="problem">{t(...PROBLEMS[problem])}</p>}</div>
    {asking ? <div className="consent">
      <p>{t("মাইক চালু থাকলে প্রতিটা শোনানোর পর আপনার গলা শোনে, আর ঠিক বললে নিজেই এগিয়ে যায়। গলা Sarvam AI-এর কাছে যায় লেখায় বদলানোর জন্য। এই অ্যাপ রেকর্ডিং রাখে না। ১৮ বছরের কম হলে বাবা-মায়ের মত লাগবে।", "With the mic on, the app listens after it plays each one and moves on when you say it right. Your voice goes to Sarvam AI to be turned into text. This app does not keep the recording. If the speaker is under 18, a parent must agree.")}</p>
      <button className="go" onClick={agree}>{t("রাজি, মাইক চালু করি", "I agree, turn on the mic")}</button>
      <button className="text" onClick={() => setAsking(false)}>{t("এখন না", "Not now")}</button>
    </div>
      : <button className="wide mic" aria-pressed={on} disabled={opening} onClick={tapMic}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        {on ? t("মাইক বন্ধ করি", "Turn off the mic") : t("বলে এগিয়ে যাই", "Say it to move on")}</button>}
    <div className="pair">
      <button className="wide" onClick={onAgain}>{t("আবার শুনি", "Hear it again")}</button>
      <button className="go" onClick={onNext}>{t("পরেরটা", "Next")}</button>
    </div>
  </div>;
}
