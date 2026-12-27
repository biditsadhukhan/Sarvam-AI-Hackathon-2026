"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { hush, say } from "@/lib/audio";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { PROMPTS } from "@/lib/game/prompts";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import type { Origin } from "@/lib/mirror/loans";
import { count, loans, stem, type Word } from "@/lib/mirror/read";
import { TimeLeft, VoiceGraph } from "../game/Scene";
import { PROBLEMS as SHARED } from "../game/shared";
import type { Text } from "@/lib/messages";
import { LANGUAGES } from "@/lib/game/languages";
import { useReady } from "../FirstRun";
import { useSettings } from "../useSettings";
import { canClip, clip } from "./clip";
import { Listeners } from "../Onward";
import { OwnVoice } from "./OwnVoice";
import { Landing } from "./Landing";
import { build, fonts, H, W, type Labels, type Scene } from "./scene";

const AGREED = "borno-khata-mirror-agreed";
const PROBLEMS: Record<string, Text> = { ...SHARED, no_clip: "This browser could not make the clip. Try Chrome or Safari." };

const ORIGIN: Record<Origin, Text> = { en: "English", fa: "Persian or Arabic", pt: "Portuguese", in: "Another Indian language", xx: "Another language" };

/** Plays a scene, and stops on its last picture. */
function Film({ scene, label, again }: { scene: Scene; label: string; again: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0), [done, setDone] = useState(false);
  useEffect(() => {
    const canvas = ref.current!, pen = canvas.getContext("2d")!;
    const scale = Math.min(2, Math.max(1, (canvas.clientWidth * (window.devicePixelRatio || 1)) / W));
    canvas.width = W * scale; canvas.height = H * scale;
    const show = (t: number) => { pen.setTransform(scale, 0, 0, scale, 0, 0); scene.draw(pen, t); };
    if (run === 0 && matchMedia("(prefers-reduced-motion: reduce)").matches) { show(scene.length); setDone(true); return; }
    setDone(false);
    let frame = 0, t = 0, last = 0;
    const step = (now: number) => {
      if (last) t += Math.min(.1, (now - last) / 1000); // a tab left in the background picks up where it was
      last = now;
      show(Math.min(t, scene.length));
      if (t < scene.length) frame = requestAnimationFrame(step); else setDone(true);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [scene, run]);
  return <div className="film"><canvas ref={ref} role="img" aria-label={label} />{done && <button className="text" onClick={() => setRun((n) => n + 1)}>{again}</button>}</div>;
}

type Phase = "ready" | "agree" | "listening" | "checking" | "result";

/** Talk or upload, watch your words split into native and borrowed ones, and see the borrowed ones turn native. */
export function Mirror() {
  const { screens, language, t, num } = useSettings();
  const practise = useReady().includes(language);
  const [phase, setPhase] = useState<Phase>("ready");
  const [upload, setUpload] = useState(false); // whether the agreement is for a file
  const [words, setWords] = useState<Word[]>([]);
  const [scene, setScene] = useState<Scene | null>(null);
  const [prompt, setPrompt] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState("");
  const [part, setPart] = useState<number | null>(null); // how much of the clip is made
  const [film, setFilm] = useState<{ file: File; url: string } | null>(null);
  const [voice, setVoice] = useState<{ audio: Blob; pass: string } | null>(null); // what is needed to speak in the speaker's own voice
  const [sample, setSample] = useState(false); // the words are the example's, not the visitor's
  const speaker = useRef<HTMLAudioElement | null>(null); // says the example
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const visit = useRef(0); // goes up when a recording is dropped, so that late answers are too
  const making = useRef(0); // the same for a clip
  const playing = useRef(0); // and for the words being read out
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };

  function shut() {
    visit.current++; playing.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null;
    speaker.current?.pause(); speaker.current = null;
    hush();
  }
  useEffect(() => {
    try { setAgreed(localStorage.getItem(AGREED) === "1"); } catch {}
    setPrompt(Math.floor(Math.random() * PROMPTS.length));
    const hidden = () => { if (document.hidden && mic.current) { shut(); setPhase("ready"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); making.current++; shut(); };
  }, []);

  // The phone's own back button goes back to the landing page, not out of the app.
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

  const sum = useMemo(() => count(words), [words]);
  useEffect(() => { // a new scene for new words, a correction, or another screen language
    let late = false;
    making.current++; setPart(null); setFilm((f) => { if (f) URL.revokeObjectURL(f.url); return null; });
    setScene(null);
    if (phase !== "result") return;
    const all = count(words);
    const labels: Labels = {
      title: t("My {language}"), app: t("Language mirror"),
      native: t("{language}"), loans: t("Borrowed"), from: Object.fromEntries(Object.entries(ORIGIN).map(([k, v]) => [k, t(v)])) as Record<Origin, string>, percent: t("{language}"),
      many: t("{native} {language}, {borrowed} borrowed", { native: num(all.native), borrowed: num(all.loans) }), say: num, roman: false,
    };
    if (all.native + all.loans > 0) fonts(words, labels).then((family) => { if (!late) setScene(build(words, labels, family)); });
    return () => { late = true; };
  }, [screens, language, phase === "result", words]);

  async function start() {
    shut(); setProblem(""); setSample(false);
    const mine = visit.current;
    try {
      const stream = await openMic();
      if (mine !== visit.current) return close(stream);
      mic.current = stream; take.current = record(stream);
    } catch (e) { return trouble(e); }
    setPhase("listening");
    timer.current = window.setTimeout(finish, TALK_LIMIT_MS);
  }
  function finish() {
    const current = take.current;
    if (!current) return;
    take.current = null;
    clearTimeout(timer.current);
    check(async () => {
      const audio = await current.stop();
      close(mic.current); mic.current = null;
      return pieces(audio, 30).catch(() => [audio]); // one piece: Sarvam takes 30 seconds
    }, true);
  }
  async function check(sound: () => Promise<Blob[]>, live = false) {
    const mine = visit.current;
    setProblem(""); setVoice(null); setPhase("checking");
    try {
      const all = await sound(), out: Word[] = [];
      let own: typeof voice = null;
      for (let i = 0; i < all.length; i += 3) { // three at a time
        for (const p of await Promise.all(all.slice(i, i + 3).map((a) => send("/game/mirror", { language, ...(live ? { live: "1" } : {}) }, a)))) {
          out.push(...p.words);
          if (p.pass && all.length === 1) own = { audio: all[0], pass: p.pass };
        }
        if (mine !== visit.current) return;
      }
      setWords(out); setVoice(own); setPhase("result"); window.scrollTo(0, 0);
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase("ready"); } }
  }
  /** For a visitor who cannot talk now: a generated recording of the example goes the same way as a real one. */
  function trySample() {
    shut(); setSample(true);
    const file = `/samples/${language}.mp3`;
    speaker.current = new Audio(file);
    speaker.current.play().catch(() => {}); // the result does not need it
    check(async () => {
      const res = await fetch(file).catch(() => { throw new Error("offline"); });
      if (!res.ok) throw new Error("other");
      return pieces(await res.blob());
    });
  }
  const leave = () => { shut(); setVoice(null); setProblem(""); setPhase("ready"); };
  const talk = () => { setPrompt((n) => (n + 1) % PROMPTS.length); if (agreed) start(); else { setUpload(false); setProblem(""); setPhase("agree"); window.scrollTo(0, 0); } };
  const agree = (yes: boolean) => { setAgreed(yes); try { localStorage.setItem(AGREED, yes ? "1" : "0"); } catch {} };

  const alike = (w: Word, said: string) => stem(w.text).toLowerCase() === said.toLowerCase();
  const move = (said: string, kind: Word["kind"]) => setWords(words.map((w) => (alike(w, said) ? { text: w.text, kind, ...(kind === "loan" ? { from: "en" as const } : {}) } : w)));
  const drop = (said: string) => setWords(words.map((w) => (alike(w, said) ? { ...w, swap: undefined } : w)));
  const unsure = [...new Set(words.filter((w) => w.kind === "unsure").map((w) => stem(w.text)))];
  const borrowed = loans(words), swapped = borrowed.filter((w) => w.swap), kept = borrowed.filter((w) => !w.swap);

  /** One after another, until something else is played or the page is left. */
  async function hearAll() {
    const mine = ++playing.current;
    try { for (const w of swapped) { if (mine !== playing.current) return; await say(w.swap!.text, language); } } catch (e) { trouble(e); }
  }
  async function make() {
    if (!scene) return;
    const mine = ++making.current;
    setProblem(""); setPart(0);
    try {
      const file = await clip(scene, () => mine === making.current, setPart);
      if (file && mine === making.current) setFilm({ file, url: URL.createObjectURL(file) });
    } catch { if (mine === making.current) setProblem("no_clip"); }
    if (mine === making.current) setPart(null);
  }
  const share = () => { navigator.share({ files: [film!.file], title: t("My {language}") }).catch(() => {}); }; // closing the share sheet is not a problem

  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem] ?? PROBLEMS.other)}</p>}</div>;
  const heard = sum.native + sum.loans + sum.unsure > 0;
  const movie = scene && <Film scene={scene} again={t("Play again")} label={t("{native} {language}, {borrowed} borrowed", { native: num(sum.native), borrowed: num(sum.loans) })} />;

  const from = Object.fromEntries(Object.entries(ORIGIN).map(([k, v]) => [k, t(v)])) as Record<Origin, string>;
  const question = <div className="question"><p className="said" lang={LANGUAGES[language].tag}>{PROMPTS[prompt][language]}</p>{screens !== language && <p className="small">{PROMPTS[prompt].en}</p>}
    <button className="text" onClick={() => setPrompt((prompt + 1) % PROMPTS.length)}>{t("Another question")}</button></div>;

  if (phase === "ready") return <Landing from={from} alert={alert} agreed={agreed} onTalk={talk} onForget={() => agree(false)}
    onSample={trySample} onUpload={() => { setUpload(true); setProblem(""); setPhase("agree"); window.scrollTo(0, 0); }} onTrouble={trouble} />;

  return <main className={`scene on-mirror at-${phase}`}>
    <header><button className="back" onClick={leave} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 className="quiet">{phase === "result" ? t("My {language}") : t("Language mirror")}</h1></header>

    {phase === "agree" && <div className="two"><div>
      {upload ? <p className="said">{t("Upload a voice note")}</p> : question}</div><div className="pane">
      <p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>
      {alert}
      {upload ? <><p className="small">{t("Up to 3 minutes. Only upload a voice you have permission to share.")}</p>
        <label className="main pick">{t("I agree, choose a file")}
          <input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.opus" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { setSample(false); check(() => pieces(f)); } }} /></label></>
        : <button className="main" onClick={() => { agree(true); start(); }}>{t("I agree, start talking")}</button>}</div></div>}

    {phase === "listening" && <div className="two"><div>{question}</div><div className="pane">
      <VoiceGraph stream={mic.current} />
      <TimeLeft ms={TALK_LIMIT_MS} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening… talk the way you always do")}</p>
      <button className="main" onClick={finish}>{t("Done")}</button></div></div>}
    {phase === "checking" && <p className="hint" aria-live="polite">{t("Sorting your words…")}</p>}

    {phase === "result" && !heard && <><p className="lead">{t("No words were heard.")}</p><button className="main" onClick={talk}>{t("Talk again")}</button></>}
    {phase === "result" && heard && <div className="mirror-pair">
      <div className="mirror-film">
        {movie}
          {alert}
          {film ? <><div className="along"><div className="pair">
              <a className="wide link" href={film.url} download={film.file.name}>{t("Save")}</a>
              {navigator.canShare?.({ files: [film.file] }) && <button className="main" onClick={share}>{t("Share")}</button>}</div></div></>
            : part !== null ? <p className="hint" aria-live="polite">{t("Making the clip…")} {num(Math.round(part * 100))}%</p>
            : canClip() ? <button className="main" disabled={!scene} onClick={make}>{t("Make a clip to share")}</button>
            : <p className="small">{t(PROBLEMS.no_clip)}</p>}
          <p className="small">{t("The clip shows the words you said. It has no sound.")}</p>
      </div>
      <div className="mirror-side">
        {sample && <p className="small">{t("This is an example, said by a computer voice. Talk to see your own words.")}</p>}
        {sum.percent === null && <p className="small">{t("It takes more than 10 words to show a percentage.")}</p>}
        {unsure.length > 0 && <section className="sort"><h2>{t("Which are these?")}</h2>
          <p className="small">{t("We were not sure, so they are not counted yet.")}</p>
          <ul>{unsure.map((u) => <li key={u}><span>{u}</span><button onClick={() => move(u, "native")}>{t("{language}")}</button><button onClick={() => move(u, "loan")}>{t("English")}</button><button onClick={() => move(u, "skip")}>{t("Skip")}</button></li>)}</ul></section>}
        {swapped.length > 0 && <section><h2>{t("The {language} words for them")}</h2>
          <ul className="swaps">{swapped.map((w) => <li key={w.said}><span>{w.said}<small>{from[w.from]}</small></span>
            <button onClick={() => { playing.current++; say(w.swap!.text, language).catch(trouble); }} aria-label={t("Hear {word}", { word: w.swap!.roman })}>{w.swap!.text} <small>{w.swap!.roman}</small></button>
            <button className="drop" onClick={() => drop(w.said)} aria-label={t("Leave out {word}", { word: w.swap!.roman })}>×</button></li>)}</ul>
          <button className="wide" onClick={hearAll}>{t("Hear them all")}</button>
          <p className="small">{t("The {language} words, and where each word came from, are suggested by AI and can be wrong. Tap × to leave one out.")} {t("Words from Sanskrit count as {language}.")}</p></section>}
        {voice && swapped.length > 0 && <OwnVoice key={swapped.map((w) => w.said).join()} {...voice} words={swapped} t={t} />}
        {kept.length > 0 && <section><h2>{t("Also borrowed")}</h2><p className="kept">{kept.map((w) => <span key={w.said}>{w.said} <small>{from[w.from]}</small></span>)}</p>
          <p className="small">{t("We found no {language} word for these. Borrowed words are part of {language} too.")}</p></section>}
        <details><summary>{t("What we heard")}</summary><p>{words.map((w) => w.text).join(" ")}</p></details>
        <div className="next"><button className="wide" onClick={talk}>{t("Talk again")}</button>
          {practise && <a className="wide link" href="/learn">{t("Listen and repeat")}</a>}</div>
        {borrowed.length > 0 && <Listeners title="Who may not understand these words?" />}
      </div></div>}
  </main>;
}
