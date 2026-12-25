"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { hush, say } from "@/lib/audio";
import { LANGUAGES } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { PROMPTS } from "@/lib/game/prompts";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import { count, english, stem, type Word } from "@/lib/mirror/read";
import { NumberLine, VoiceGraph } from "../game/Scene";
import { PROBLEMS as SHARED } from "../game/shared";
import { AppLanguage } from "../Pickers";
import { useSettings } from "../useSettings";
import { canClip, clip } from "./clip";
import { OwnVoice } from "./OwnVoice";
import { build, fonts, H, W, type Labels, type Scene } from "./scene";

const LANGUAGE = "bn", AGREED = "borno-khata-mirror-agreed";
const PROBLEMS: Record<string, [string, string]> = { ...SHARED, no_clip: ["এই ব্রাউজারে ক্লিপ বানানো গেল না। Chrome বা Safari দিয়ে দেখুন।", "This browser could not make the clip. Try Chrome or Safari."] };
const swap = (text: string, roman: string) => ({ text, roman, bank: false });
/** Shown before anyone has spoken. */
const EXAMPLE: Word[] = [
  { text: "আজ", kind: "native" }, { text: "office-এ", kind: "english", swap: swap("কার্যালয়", "karjaloy") }, { text: "অনেক", kind: "native" }, { text: "কাজ", kind: "native" }, { text: "ছিল,", kind: "native" },
  { text: "তাই", kind: "native" }, { text: "বাড়ি", kind: "native" }, { text: "ফিরতে", kind: "native" }, { text: "late", kind: "english", swap: swap("দেরি", "deri") }, { text: "হল।", kind: "native" },
  { text: "রাস্তায়", kind: "native" }, { text: "খুব", kind: "native" }, { text: "traffic", kind: "english", swap: swap("যানজট", "janjot") }, { text: "ছিল।", kind: "native" },
];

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

/** Talk or upload, watch your words split into Bengali and English, and see the English ones turn into Bengali. */
export function Mirror() {
  const { ready, english: inEnglish, t, num, switchApp } = useSettings();
  const [phase, setPhase] = useState<"ready" | "listening" | "checking" | "result">("ready");
  const [words, setWords] = useState<Word[]>([]);
  const [scene, setScene] = useState<Scene | null>(null);
  const [prompt, setPrompt] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState("");
  const [part, setPart] = useState<number | null>(null); // how much of the clip is made
  const [film, setFilm] = useState<{ file: File; url: string } | null>(null);
  const [voice, setVoice] = useState<{ audio: Blob; pass: string } | null>(null); // what is needed to speak in the speaker's own voice
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const visit = useRef(0); // goes up when a recording is dropped, so that late answers are too
  const making = useRef(0); // the same for a clip
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  const { en: name, bn } = LANGUAGES[LANGUAGE];

  function shut() {
    visit.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null;
    hush();
  }
  useEffect(() => {
    try { setAgreed(localStorage.getItem(AGREED) === "1"); } catch {}
    setPrompt(Math.floor(Math.random() * PROMPTS.length));
    const hidden = () => { if (document.hidden && mic.current) { shut(); setPhase("ready"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); making.current++; shut(); };
  }, []);

  const shown = phase === "result" ? words : EXAMPLE;
  const sum = useMemo(() => count(words), [words]);
  useEffect(() => { // a new scene for new words, a correction, or another screen language
    if (!ready) return;
    let late = false;
    making.current++; setPart(null); setFilm((f) => { if (f) URL.revokeObjectURL(f.url); return null; });
    const all = count(shown);
    const labels: Labels = {
      title: phase === "result" ? t(`আমার ${bn}`, `My ${name}`) : t("যেমন", "For example"), app: t("ভাষার আয়না", "Language mirror"),
      native: t(bn, name), english: t("ইংরেজি থেকে", "From English"), percent: t(bn, name),
      many: t(`${num(all.native)}টা ${bn}, ${num(all.english)}টা ইংরেজি`, `${all.native} ${name}, ${all.english} English`), say: num, roman: false,
    };
    setScene(null);
    if (all.native + all.english > 0) fonts(shown, labels).then((family) => { if (!late) setScene(build(shown, labels, family)); });
    return () => { late = true; };
  }, [ready, inEnglish, phase === "result", words]);

  async function start() {
    shut(); setProblem("");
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
        for (const p of await Promise.all(all.slice(i, i + 3).map((a) => send("/game/mirror", { language: LANGUAGE, ...(live ? { live: "1" } : {}) }, a)))) {
          out.push(...p.words);
          if (p.pass && all.length === 1) own = { audio: all[0], pass: p.pass };
        }
        if (mine !== visit.current) return;
      }
      setWords(out); setVoice(own); setPhase("result"); window.scrollTo(0, 0);
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase("ready"); } }
  }
  const again = () => { shut(); setVoice(null); setProblem(""); setPhase("ready"); };
  const agree = (yes: boolean) => { setAgreed(yes); try { localStorage.setItem(AGREED, yes ? "1" : "0"); } catch {} };

  const alike = (w: Word, said: string) => stem(w.text).toLowerCase() === said.toLowerCase();
  const move = (said: string, kind: Word["kind"]) => setWords(words.map((w) => (alike(w, said) ? { text: w.text, kind } : w)));
  const drop = (said: string) => setWords(words.map((w) => (alike(w, said) ? { ...w, swap: undefined } : w)));
  const unsure = [...new Set(words.filter((w) => w.kind === "unsure").map((w) => stem(w.text)))];
  const borrowed = english(words), swapped = borrowed.filter((w) => w.swap), kept = borrowed.filter((w) => !w.swap);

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
  const share = () => { navigator.share({ files: [film!.file], title: t(`আমার ${bn}`, `My ${name}`) }).catch(() => {}); }; // closing the share sheet is not a problem

  const alert = <div role="alert">{problem && <p className="problem">{t(...(PROBLEMS[problem] ?? PROBLEMS.other))}</p>}</div>;
  const heard = sum.native + sum.english + sum.unsure > 0;
  const movie = scene && <Film scene={scene} again={t("আবার দেখি", "Play again")} label={phase === "result"
    ? t(`${num(sum.native)}টা ${bn} আর ${num(sum.english)}টা ইংরেজি শব্দ`, `${sum.native} ${name} and ${sum.english} English words`)
    : t("উদাহরণ: একটা বাক্যের ইংরেজি শব্দ বাংলা হয়ে যাচ্ছে", "Example: the English words of a sentence turn into Bengali")} />;

  return <main className={`scene on-mirror at-${phase}`}>
    <header>{phase === "ready" ? <a className="back" href="/" aria-label={t("ফিরে যান", "Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a>
      : <button className="back" onClick={again} aria-label={t("ফিরে যান", "Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
      <h1>{t("ভাষার আয়না", "Language mirror")}</h1>{phase === "ready" && <AppLanguage english={inEnglish} onSwitch={switchApp} />}</header>

    {phase === "ready" && <div className="mirror-pair">
      <div className="mirror-side">
        <p className="lead">{t("আধ মিনিট বাংলায় কথা বলুন। দেখুন কোন শব্দগুলো ইংরেজি থেকে এসেছে, আর সেগুলোর বাংলা কী।", "Talk in Bengali for half a minute. See which of your words came from English, and what they turn into.")}</p>
        <div className="ask"><p className="small">{t("কী বলবেন ভাবছেন?", "Not sure what to say?")}</p><p>{PROMPTS[prompt].bn}</p>{inEnglish && <p className="small">{PROMPTS[prompt].en}</p>}
          <button className="text" onClick={() => setPrompt((prompt + 1) % PROMPTS.length)}>{t("অন্য প্রশ্ন", "Another question")}</button></div>
        <label className="tick"><input type="checkbox" checked={agreed} onChange={(e) => agree(e.target.checked)} />
          <span>{t("আমার বয়স ১৮ বা তার বেশি, অথবা আমার বাবা-মা মত দিয়েছেন। রেকর্ডিং আর তার লেখা Sarvam AI-এর কাছে যায়। এই অ্যাপ কোনোটাই রাখে না।", "I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</span></label>
        {alert}
        <button className="go" disabled={!agreed} onClick={start}>{t("বলা শুরু করি", "Start talking")}</button>
        <label className={`wide pick ${agreed ? "" : "off"}`}>{t("রেকর্ডিং দিই", "Upload a voice note")}
          <input type="file" disabled={!agreed} accept="audio/*,.m4a,.mp3,.wav,.ogg,.opus" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) check(() => pieces(f)); }} /></label>
        <p className="small">{t("তিন মিনিট পর্যন্ত। যাঁর গলা, তাঁর অনুমতি থাকলে তবেই দিন।", "Up to 3 minutes. Only upload a voice you have permission to share.")}</p>
        <a className="text more" href="/game/play">{t("শব্দের খেলাগুলো", "Word games")}</a>
      </div>
      {movie}
    </div>}

    {phase === "listening" && <>
      <p className="line">{PROMPTS[prompt].bn}</p>
      <VoiceGraph stream={mic.current} />
      <NumberLine ms={TALK_LIMIT_MS} num={num} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("শুনছি… যেমন রোজ বলেন, তেমনই বলুন", "Listening… talk the way you always do")}</p>
      <button className="go" onClick={finish}>{t("বলা শেষ", "Done")}</button></>}
    {phase === "checking" && <p className="hint" aria-live="polite">{t("শব্দগুলো সাজাচ্ছি…", "Sorting your words…")}</p>}

    {phase === "result" && !heard && <><p className="lead">{t("কোনো কথা শোনা যায়নি।", "No words were heard.")}</p><button className="go" onClick={again}>{t("আবার বলি", "Talk again")}</button></>}
    {phase === "result" && heard && <div className="mirror-pair">
      {movie}
      <div className="mirror-side">
        {sum.percent === null && <p className="small">{t("শতাংশ দেখাতে দশটার বেশি শব্দ লাগে।", "It takes more than 10 words to show a percentage.")}</p>}
        {unsure.length > 0 && <section className="sort"><h2>{t("এগুলো কোথাকার?", "Which are these?")}</h2>
          <p className="small">{t("আমরা নিশ্চিত নই, তাই হিসেবে ধরিনি।", "We were not sure, so they are not counted yet.")}</p>
          <ul>{unsure.map((u) => <li key={u}><span>{u}</span><button onClick={() => move(u, "native")}>{t(bn, name)}</button><button onClick={() => move(u, "english")}>{t("ইংরেজি", "English")}</button><button onClick={() => move(u, "skip")}>{t("বাদ", "Skip")}</button></li>)}</ul></section>}
        {swapped.length > 0 && <section><h2>{t("ইংরেজি থেকে বাংলা", "From English to Bengali")}</h2>
          <ul className="swaps">{swapped.map((w) => <li key={w.said}><span>{w.said}</span>
            <button onClick={() => say(w.swap!.text, LANGUAGE).catch(trouble)} aria-label={t(`${w.swap!.text}, শুনুন`, `Hear ${w.swap!.roman}`)}>{w.swap!.text} <small>{w.swap!.roman}</small></button>
            <button className="drop" onClick={() => drop(w.said)} aria-label={t(`${w.swap!.text} বাদ দিন`, `Leave out ${w.swap!.roman}`)}>×</button></li>)}</ul>
          <p className="small">{t("বাংলা শব্দগুলো AI-এর প্রস্তাব, ভুল হতে পারে। যেটা মানায় না, × দিয়ে বাদ দিন।", "The Bengali words are suggested by AI and can be wrong. Tap × to leave one out.")}</p></section>}
        {voice && swapped.length > 0 && <OwnVoice key={swapped.map((w) => w.said).join()} {...voice} words={swapped} t={t} />}
        {kept.length > 0 && <p className="small">{t("এগুলোও ইংরেজি থেকে", "Also from English")}: {kept.map((w) => w.said).join(", ")}</p>}
        {alert}
        {film ? <><div className="along"><div className="pair">
            <a className="wide link" href={film.url} download={film.file.name}>{t("সেভ করি", "Save")}</a>
            {navigator.canShare?.({ files: [film.file] }) && <button className="go" onClick={share}>{t("শেয়ার করি", "Share")}</button>}</div></div></>
          : part !== null ? <p className="hint" aria-live="polite">{t("ক্লিপ বানাচ্ছি…", "Making the clip…")} {num(Math.round(part * 100))}%</p>
          : canClip() ? <button className="go" disabled={!scene} onClick={make}>{t("শেয়ার করার ক্লিপ বানাই", "Make a clip to share")}</button>
          : <p className="small">{t(...PROBLEMS.no_clip)}</p>}
        <p className="small">{t("ক্লিপে আপনার বলা কথাগুলো দেখা যায়, গলা থাকে না।", "The clip shows the words you said. It has no sound.")}</p>
        <details><summary>{t("যা শুনেছি", "What we heard")}</summary><p>{words.map((w) => w.text).join(" ")}</p></details>
        <button className="text" onClick={again}>{t("আবার বলি", "Talk again")}</button>
      </div></div>}
  </main>;
}
