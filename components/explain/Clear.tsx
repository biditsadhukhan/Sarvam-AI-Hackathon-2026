"use client";
import { useEffect, useRef, useState } from "react";
import { lines, type Step } from "@/lib/explain/draft";
import type { Topic } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { PROBLEMS } from "../game/shared";
import { MicIcon } from "../guide/Guide";
import { useSettings } from "../useSettings";

type Of<K extends Step["step"]> = Extract<Step, { step: K }>;
const Mark = ({ ok }: { ok: boolean }) => { const { t } = useSettings(), say = t(ok ? "Yes" : "No"); return ok ? <svg className="yes" viewBox="0 0 24 24" role="img" aria-label={say}><path d="M4 13l5 5L20 6" /></svg> : <svg className="no" viewBox="0 0 24 24" role="img" aria-label={say}><path d="M6 6l12 12M18 6L6 18" /></svg>; };

/** The agent at work, step by step as it happens. A page that is left stops it. */
export function useClear() {
  const { language } = useSettings();
  const [steps, setSteps] = useState<Step[] | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  /** Resolves to its last word, or to null when it was stopped or failed. */
  async function start(text: string, listener: "patient" | "grandmother"): Promise<Of<"done"> | null> {
    const mine = stop.current = new AbortController();
    setSteps([]); setProblem(""); setBusy(true);
    try {
      const res = await fetch("/explain/clear", { method: "POST", signal: mine.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, listener, text }) }).catch(() => { throw new Error("offline"); });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "other");
      const from = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "", last: Of<"done"> | null = null;
      for (;;) {
        const { done, value } = await from.read();
        if (done) break;
        const got = lines(buffer + value); buffer = got.rest;
        const bad = got.steps.find((s): s is Of<"failed"> => s.step === "failed");
        if (bad) throw new Error(bad.error);
        last = got.steps.find((s): s is Of<"done"> => s.step === "done") ?? last;
        if (!mine.signal.aborted) setSteps((all) => [...(all ?? []), ...got.steps]);
      }
      if (!last) throw new Error("other");
      if (!mine.signal.aborted) { setBusy(false); return last; }
    } catch (e) { const m = (e as Error).message; if (!mine.signal.aborted) setProblem(PROBLEMS[m] ? m : "other"); }
    if (!mine.signal.aborted) setBusy(false);
    return null;
  }
  return { steps, busy, problem, start };
}
/** What it is doing just now. `last`: the last step that came. */
export function doing(last: Step | undefined, { t, num }: Pick<ReturnType<typeof useSettings>, "t" | "num">) {
  return !last ? t("Looking for hard words…") : last.step === "draft" ? t("Checking version {n}…", { n: num(last.round) }) : last.step === "find" ? t("Writing version {n}…", { n: num(1) })
    : last.step === "check" && !last.hard.length && !last.lost.length && !last.added.length && last.numbers || last.step === "listen" && !last.missed.length ? t("She is saying back what she understood…") : t("Trying again…");
}

/**
 * The agent, after the speaker's own try and never before it: it words the message more simply, checks its own work where everyone can see it, and tries again. It only offers a text. `left`: points of the
 * lesson that were not said, which it does not add.
 */
export function Clear({ text, listener, topic, left, onUse, onSpeak }: { text: string; listener: "patient" | "grandmother"; topic?: Topic; left: number[]; onUse: (text: string) => void; onSpeak: () => void }) {
  const { language, screens, t, num } = useSettings(), tag = LANGUAGES[language].tag;
  const { steps, busy, problem, start: begin } = useClear(), start = () => { begin(text, listener); };

  if (!steps) return <section className="clear"><h2>{t("How would the agent say it?")}</h2>
    <p>{t("It writes a simpler version, checks its own work, and tries again until it is clear. You decide what to do with it.")}</p>
    <button className="wide" onClick={start}>{t("Show me")}</button></section>;

  const done = steps.find((s): s is Of<"done"> => s.step === "done"), last = steps.at(-1), rounds = steps.filter((s): s is Of<"draft"> => s.step === "draft");
  const now = doing(last, { t, num });
  return <section className="clear"><h2>{t("How would the agent say it?")}</h2>
    <ol className="work" aria-live="polite">{rounds.map((d) => {
      const c = steps.find((s): s is Of<"check"> => s.step === "check" && s.round === d.round), h = steps.find((s): s is Of<"listen"> => s.step === "listen" && s.round === d.round);
      return <li key={d.round}><b>{t("Version {n}", { n: num(d.round) })}</b><p lang={tag}>{d.text}</p>
        {c && <ul className="points">
          <li><Mark ok={!c.hard.length} /><span>{c.hard.length ? <>{t("Still hard:")} <span lang={tag}>{c.hard.join(", ")}</span></> : c.maybe.length ? <>{t("These words may still be hard:")} <span lang={tag}>{c.maybe.join(", ")}</span></> : t("No hard words")}</span></li>
          <li><Mark ok={!c.lost.length && !c.added.length} /><span>{c.lost.length ? <>{t("Lost or changed:")} <span lang={tag}>{c.lost.join(" ")}</span></> : c.added.length ? <>{t("You did not say this:")} <span lang={tag}>{c.added.join(" ")}</span></> : t("Says the same as you did")}</span></li>
          <li><Mark ok={c.numbers} /><span>{t(c.numbers ? "Every number is the same" : "A number had changed")}</span></li>
          {h && <li><Mark ok={!h.missed.length} /><span>{t(h.missed.length ? "She did not get all of it:" : "She said it back:")} <span lang={tag}>{h.say}</span>{screens === "en" && h.english && <small lang="en">{h.english}</small>}</span></li>}</ul>}</li>; })}</ol>
    {busy && !done && <p className="hint" aria-live="polite">{now}</p>}
    {problem && <><p className="problem" role="alert">{t(PROBLEMS[problem])}</p><button className="wide" onClick={start}>{t("Try again")}</button></>}
    {done && (done.text ? <div className="offer"><h3>{t(done.clear ? "This version passed every check" : "The best it could do")}</h3>
      <blockquote lang={tag}>{done.text}</blockquote>{screens === "en" && done.english && <p className="small" lang="en">{done.english}</p>}
      {done.hard.length > 0 && <p>{t("These words may still be hard:")} <b lang={tag}>{done.hard.join(", ")}</b></p>}
      {topic && left.length > 0 && <><p>{t("It adds nothing that you did not say. You still have to tell them:")}</p><ul className="points">{left.map((i) => <li key={i}><Mark ok={false} /><span>{t(topic.points[i])}</span></li>)}</ul></>}
      <p className="small">{t("AI wrote this, and AI checked it. Read it yourself before you use it.")}</p>
      <div className="hand"><button className="main" onClick={onSpeak}><span className="with-mic"><MicIcon />{t("Now say it yourself")}</span></button><button className="wide" onClick={() => onUse(done.text!)}>{t("Use this text")}</button></div></div>
      : <p>{t("It could not say this more simply without changing what it means, so it offers nothing. Try it yourself, with the everyday words above.")}</p>)}</section>;
}
