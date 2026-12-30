"use client";
import { useEffect, useRef, useState } from "react";
import { hush, line, play } from "@/lib/audio";
import { LANGUAGES } from "@/lib/game/languages";
import { has } from "@/lib/story/parts";
import type { Story as Tale } from "@/lib/story/ready";
import type { Text } from "@/lib/messages";
import { hasPicture, Picture } from "../Picture";
import { useSettings } from "../useSettings";

/** The line with the letter's words lit up, so a child sees where they are heard. */
function Lit({ text, words }: { text: string; words: readonly string[] }) {
  return <>{text.split(new RegExp(`(${words.join("|")})`)).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</>;
}

/** A story told line by line: the picture of whoever is speaking moves the way the voice feels. A tap on a line hears it again. */
export function Story({ story, drawings, onNext, onProblem }: { story: Tale; drawings?: Record<string, string | undefined>; onNext: { text: Text; go: () => void }; onProblem: (e: Error) => void }) {
  const { language, t } = useSettings();
  const [at, setAt] = useState(-1), run = useRef(0);
  const { parts, words, files } = story, tag = LANGUAGES[language].tag;
  const clip = (i: number) => files ? files[i] : () => line(parts[i], language);

  async function tell(from: number, one = false) {
    const mine = ++run.current;
    try {
      for (let i = from; i < parts.length; i++) {
        if (mine !== run.current) return;
        setAt(i);
        // The next line is made while this one plays. One at a time, because the acting voice takes few calls at once.
        if (!files && !one && parts[i + 1]) line(parts[i + 1], language).catch(() => {});
        await play(clip(i));
        if (one) break;
      }
      if (mine === run.current) setAt(-1);
    } catch (e) { if (mine === run.current) { setAt(-1); if (!/NotAllowed|Abort/.test((e as Error).name)) onProblem(e as Error); } }
  }
  useEffect(() => { tell(0); return () => { run.current++; hush(); }; }, []);

  const now = parts[at], seen = words.filter((w) => hasPicture(w) || drawings?.[w]), spoken = now && seen.filter((w) => has(now.text, w));
  return <div className="tale">
    <div className={`stage ${now?.feel ? `is-${now.feel}` : ""}`} key={at} aria-hidden="true">
      {seen.length ? seen.map((w) => <span key={w} className={!spoken?.length || spoken.includes(w) ? "on" : ""}><Picture word={w} drawing={drawings?.[w]} /></span>) : <span className="on tale-letter">{story.letter}</span>}
    </div>
    <ol className="lines" lang={tag}>{parts.map((p, i) => <li key={i}><button aria-current={i === at ? "step" : undefined} onClick={() => tell(i, true)}><Lit text={p.text} words={words} /></button></li>)}</ol>
    <div className="pair"><button className="wide" onClick={() => (at >= 0 ? (run.current++, hush(), setAt(-1)) : tell(0))}>{t(at >= 0 ? "Stop" : "Hear it again")}</button>
      <button className="go" onClick={onNext.go}>{t(onNext.text)}</button></div>
    <p className="small">{t("An AI voice tells the story.")}</p>
  </div>;
}
