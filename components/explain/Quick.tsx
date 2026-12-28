"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { hush, play } from "@/lib/audio";
import { APP_NAME, FEEDBACK } from "@/lib/brand";
import { LANGUAGES } from "@/lib/game/languages";
import { clipOf, linesOf, ROUNDS, saidTo, type Line } from "@/lib/quick";
import { Listener } from "../Listener";
import { Swap, turn } from "../Swap";
import { useSettings } from "../useSettings";
import { Stage } from "./Stage";

const SOUND = "akshara-sound", READ_MS = 3200;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The gap, felt in half a minute: she says yes, you guess what she will do, you see her do it, and with easier words it ends well. The voices are recordings, so nothing is sent. `go` leads on to a real lesson. */
export function Quick({ go }: { go: React.ReactNode }) {
  const { language, screens, t, num } = useSettings(), tag = LANGUAGES[language].tag, other = screens !== language;
  const [at, setAt] = useState(0), [guess, setGuess] = useState<boolean | null>(null), [right, setRight] = useState(0), [copied, setCopied] = useState(false), [tall, setTall] = useState(0), [turned, setTurned] = useState<number[]>([]);
  const [sound, setSound] = useState(true), [step, setStep] = useState(0), [playing, setPlaying] = useState(false), telling = useRef(0);
  const box = useRef<HTMLElement>(null), first = useRef<HTMLButtonElement>(null), begun = at > 0 || guess !== null;
  // The buttons change places with each other, so the keyboard is taken along, and on a phone the page follows.
  useEffect(() => {
    if (!begun) return;
    first.current?.focus({ preventScroll: true });
    const card = box.current!, tall = card.offsetHeight > innerHeight; // then its top is what counts: the words to tap are there
    card.scrollIntoView({ block: tall ? "start" : "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at, guess, begun]);
  // While the question is on a phone's screen, nothing floats over its buttons.
  useEffect(() => {
    const seen = new IntersectionObserver(([x]) => document.body.toggleAttribute("data-asked", x.isIntersecting));
    seen.observe(box.current!);
    try { setSound(localStorage.getItem(SOUND) !== "off"); } catch {}
    return () => { seen.disconnect(); document.body.removeAttribute("data-asked"); telling.current++; hush(); };
  }, []);
  /** Goes through the lines, each with its voice, or without one for as long as it takes to read. The first call comes from a tap, so phones let it play. */
  async function tell(lines: Line[], aloud = sound) {
    const mine = ++telling.current;
    hush();
    for (const [i, l] of lines.entries()) {
      setStep(i); setPlaying(aloud);
      const read = () => (i < lines.length - 1 ? wait(READ_MS) : undefined);
      await (aloud ? play(clipOf(language, ROUNDS[at].who, l.id)).catch(read) : read());
      if (mine !== telling.current) return;
    }
    setPlaying(false);
  }
  const stop = () => { telling.current++; hush(); setPlaying(false); };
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
      <div className="quick-do">{go}<button ref={first} className="wide" onClick={share}>{t(copied ? "Copied. Now send it!" : "Challenge a friend")}</button></div>
      <p className="small"><a href={post} target="_blank" rel="noreferrer">{t("Tell us what you think")}</a> {t("This opens X with a short text. You decide what to post.")}</p></article>;
  }
  const words = saidTo(language, round), hard = words.filter((w) => w.to).length, helps = told && !round.got, clear = helps && turned.length === hard, good = round.got || clear;
  const parts = (["told", "guessed", "clear"] as const).filter((x) => x !== "clear" || round.then).map((x) => ({ x, lines: linesOf(language, round, x) })), now = clear ? "clear" : told ? "guessed" : "told", lines = parts.find((p) => p.x === now)!.lines;
  const choose = (does: boolean) => { setGuess(does); if (does === round.got) setRight(right + 1); tell(linesOf(language, round, "guessed")); };
  const touch = (i: number) => { const next = turn(turned, i); setTurned(next); if (next.length === hard) tell(linesOf(language, round, "clear")); else if (clear) { stop(); setStep(0); } };
  const mute = () => { const next = !sound; setSound(next); if (!next) stop(); try { localStorage.setItem(SOUND, next ? "on" : "off"); } catch {} };
  return <article ref={box} className={`nod quick hue-${round.hue}`} aria-labelledby="quick" style={{ "--was": `${tall}px` } as CSSProperties}>
    <div className="quick-at"><b>{t(round.place)}</b><span className="part-bars" role="img" aria-label={`${num(at + 1)}/${num(all)}`}>{ROUNDS.map((r, i) => <i key={r.who} data-on={i <= at || undefined} />)}</span>
      <button type="button" className="mute" aria-pressed={sound} onClick={mute}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />{sound ? <path className="off" d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path className="off" d="M16 9.5l5 5M21 9.5l-5 5" />}</svg><span>{t(sound ? "Sound on" : "Sound off")}</span></button></div>
    <blockquote key={`said ${at}`} className="mine"><small>{t("You said")}</small><p lang={tag}>{words.map((w, i) => <span key={i}>{helps && w.to ? <Swap said={w.text} easy={w.to} turned={turned.includes(i)} onTurn={() => touch(i)} /> : w.text} </span>)}</p>{other && <small>{t(round.english)}</small>}</blockquote>
    <div key={`play ${at}`} className="cinema"><Stage who={round.who} told={!told} good={good} step={round.caller ? step : 1} />
      <button type="button" className="subtitle" onClick={() => (playing ? stop() : tell(lines, true))}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{playing ? <path className="bars" d="M5 10v4M9.7 6v12M14.3 8v8M19 10v4" /> : <path className="start" d="M8 5.5v13l10.5-6.5z" />}</svg>
        {/* All that is heard in this round stands in the same place, so that nothing moves. On a phone, where room is short, only what belongs to this point. */}
        <span>{parts.flatMap((p) => p.lines.map((l, i) => <span key={`${p.x} ${l.id}`} data-on={(p.x === now && i === step) || undefined} data-later={p.x !== now || undefined}><small>{t(l.by)}</small><b lang={tag}>{l.text}</b>{other && <small>{t(l.english)}</small>}</span>))}</span></button></div>
    <div key={`ask ${at}`} className="quick-ask"><h2 id="quick" role="status">{!told ? t("What will she do now?") : clear ? t(round.does) : <><small>{t(guess === round.got ? "You guessed right." : "Not this time.")}</small> {t(round.got ? round.does : round.fails)}</>}</h2>
      <div className="quick-do">{told ? <><p>{t(round.got ? "You used everyday words." : clear ? "The same message, in everyday words." : "Tap the orange words, and see what changes.")}</p>
        <button ref={first} className={helps && !clear ? "wide" : "main"} onClick={() => { stop(); setStep(0); setTall(box.current!.offsetHeight); setTurned([]); setGuess(null); setAt(at + 1); }}>{t("Next")}</button></>
        : [true, false].map((does) => <button key={String(does)} ref={does ? first : undefined} className="pick-end" onClick={() => choose(does)}>{t(does ? round.does : round.fails)}</button>)}</div></div></article>;
}
