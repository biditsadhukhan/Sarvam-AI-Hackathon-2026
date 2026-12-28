"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { APP_NAME, FEEDBACK } from "@/lib/brand";
import { nod } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { ROUNDS, saidTo } from "@/lib/quick";
import { Listener } from "../Listener";
import { moodAt, Swap, turn } from "../Swap";
import { useSettings } from "../useSettings";

/** The gap, felt in twenty seconds: she says yes, you guess whether she understood, see what she thought, and help her with easier words. Nothing is sent, and nothing is kept. */
export function Quick() {
  const { language, screens, t, num } = useSettings(), tag = LANGUAGES[language].tag, other = screens !== language;
  const [at, setAt] = useState(0), [guess, setGuess] = useState<boolean | null>(null), [right, setRight] = useState(0), [copied, setCopied] = useState(false), [tall, setTall] = useState(0), [turned, setTurned] = useState<number[]>([]);
  const box = useRef<HTMLElement>(null), first = useRef<HTMLButtonElement>(null), begun = at > 0 || guess !== null;
  // The buttons change places with each other, so the keyboard is taken along, and on a phone the page follows.
  useEffect(() => {
    if (!begun) return;
    first.current?.focus({ preventScroll: true });
    const card = box.current!, tall = card.offsetHeight > innerHeight; // then its top is what counts: the words to tap are there
    (tall ? card : card.querySelector(".quick-ask") ?? card).scrollIntoView({ block: tall ? "start" : "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at, guess, begun]);
  // While the question is on a phone's screen, nothing floats over its buttons.
  useEffect(() => {
    const seen = new IntersectionObserver(([x]) => document.body.toggleAttribute("data-asked", x.isIntersecting));
    seen.observe(box.current!);
    return () => { seen.disconnect(); document.body.removeAttribute("data-asked"); };
  }, []);
  const all = ROUNDS.length, round = ROUNDS[at], told = guess !== null, score = { n: num(right), all: num(all) };

  if (!round) {
    const share = async () => {
      const text = t("Three people say “yes”. Which of them really understood? I got {n} of {all} right. Can you do better?", score), url = `${location.origin}/`;
      if (navigator.share) return void navigator.share({ text, url }).catch(() => {}); // closing the share sheet is not a problem
      try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); } catch {}
    };
    // The account is named inside the text: X shows a post that begins with one to few people.
    const post = `https://x.com/intent/post?${new URLSearchParams({ text: `${t("I took the quick test in {app} and got {n} of {all} right.", { ...score, app: APP_NAME })} @${FEEDBACK}\n\n${t("What I think:")} ` })}`;
    return <article ref={box} className="nod quick is-done hue-teal" style={{ "--was": `${tall}px` } as CSSProperties} aria-labelledby="quick">
      <div className="three" aria-hidden="true">{ROUNDS.map((r) => <span key={r.who} className={`hue-${r.hue}`}><Listener of={r.who} mood={r.got ? "glad" : "puzzled"} /></span>)}</div>
      <h2 id="quick" role="status">{t("You got {n} of {all} right.", score)}</h2>
      <p>{t("All three said yes. Only one had understood. So do not stop at a yes: ask what they understood.")}</p>
      <div className="quick-do"><button ref={first} className="main" onClick={share}>{t(copied ? "Copied. Now send it!" : "Challenge a friend")}</button>
        <a className="wide link" href={post} target="_blank" rel="noreferrer">{t("Tell us what you think")}</a></div>
      <p className="small">{t("This opens X with a short text. You decide what to post.")}</p></article>;
  }
  const words = saidTo(language, round), hard = words.filter((w) => w.to).length, left = hard - turned.length, helps = told && !round.got, clear = helps && !left;
  // Both thoughts stand in the same place, so that the card keeps its size.
  const thoughts = [{ ...round, on: !clear }, ...(round.then ? [{ ...round.then, on: clear }] : [])];
  return <article ref={box} className={`nod quick hue-${round.hue}`} aria-labelledby="quick" style={{ "--was": `${tall}px` } as CSSProperties}>
    <p className="quick-at"><b>{t("Quick test")}</b><span className="part-bars" aria-hidden="true">{ROUNDS.map((r, i) => <i key={r.who} data-on={i <= at || undefined} />)}</span><span>{num(at + 1)}/{num(all)}</span></p>
    <blockquote key={`said ${at}`} className="mine"><small>{t("You said")}</small><p lang={tag}>{words.map((w, i) => <span key={i}>{helps && w.to ? <Swap said={w.text} easy={w.to} turned={turned.includes(i)} onTurn={() => setTurned(turn(turned, i))} /> : w.text} </span>)}</p>{other && <small>{t(round.english)}</small>}</blockquote>
    <div className="hers"><div className="thought" data-told={told}><small>{t("What they were thinking")}</small><div>{thoughts.map((x) => <div key={x.thinks} data-on={(told && x.on) || undefined}><p lang={tag}>{x.thought[language]}</p>{other && <small>{t(x.thinks)}</small>}</div>)}</div></div>
      <Listener key={at} of={round.who} mood={helps ? moodAt(turned.length, hard) : "glad"} nods={!told} />
      <blockquote key={`yes ${at}`} className="yes-yes"><small>{t("What they said")}</small><p lang={tag}>{nod(language, round.nod)}</p>{other && <small>{t("Yes, yes, all right.")}</small>}</blockquote></div>
    <div key={`ask ${at}`} className="quick-ask"><h2 id="quick" role="status">{clear ? t("Now she understands.") : told ? <>{t(guess === round.got ? "You guessed right." : "Not this time.")} {t(round.got ? "She understood." : "She had not understood.")}</> : t("Did she understand?")}</h2>
      <div className="quick-do">{told ? <><p>{t(round.got ? "You used everyday words." : clear ? "The same message, in everyday words." : "Tap the orange words to help her.")}</p>
        <button ref={first} className={helps && !clear ? "wide" : "main"} onClick={() => { setTall(box.current!.offsetHeight); setTurned([]); setGuess(null); setAt(at + 1); }}>{t("Next")}</button></>
        : [true, false].map((yes) => <button key={String(yes)} ref={yes ? first : undefined} className="main" onClick={() => { setGuess(yes); if (yes === round.got) setRight(right + 1); }}>{t(yes ? "Yes" : "No")}</button>)}</div></div></article>;
}
