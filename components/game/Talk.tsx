"use client";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { hush, say } from "@/lib/audio";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { join, purity, TALK_LIMIT_MS, type Report } from "@/lib/game/report";
import { PROBLEMS, type T } from "./shared";

const PROMPTS: { en: string; bn: string; hi: string }[] = [
  { bn: "আজ সকাল থেকে কী কী করলেন?", hi: "आज सुबह से क्या-क्या किया?", en: "What have you done since this morning?" },
  { bn: "আপনার ঘরে কী কী আছে?", hi: "आपके कमरे में क्या-क्या है?", en: "What is in your room?" },
  { bn: "ছোটবেলার স্কুলের একটা গল্প বলুন।", hi: "अपने बचपन के स्कूल का कोई किस्सा सुनाइए।", en: "Tell a story from your school days." },
  { bn: "ছুটির দিনে কী করতে ভালো লাগে?", hi: "छुट्टी के दिन क्या करना अच्छा लगता है?", en: "What do you like to do on a day off?" },
  { bn: "আপনার প্রিয় খাবারটা কীভাবে রান্না হয়?", hi: "आपका पसंदीदा खाना कैसे बनता है?", en: "How is your favourite dish cooked?" },
  { bn: "শেষ কোথায় বেড়াতে গিয়েছিলেন? কেমন লাগল?", hi: "पिछली बार कहाँ घूमने गए थे? कैसा लगा?", en: "Where did you last travel? How was it?" },
];

/** Speak on a prompt, or upload a recording, and see which borrowed words came up. Never ranked, and nothing is stored. */
export function Talk({ language, upload, t, num, roman, onExit }: { language: Language; upload: boolean; t: T; num: (n: number) => string; roman: boolean; onExit: () => void }) {
  const [prompt, setPrompt] = useState(() => Math.floor(Math.random() * PROMPTS.length));
  const [phase, setPhase] = useState<"ready" | "listening" | "checking" | "result">("ready");
  const [result, setResult] = useState<Report | null>(null);
  const [problem, setProblem] = useState("");
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  const visit = useRef(0); // goes up when this screen is left, so that late answers are dropped
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };

  function shut() {
    visit.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null;
    hush();
  }
  useEffect(() => {
    const hidden = () => { if (document.hidden && mic.current) { shut(); setPhase("ready"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); shut(); };
  }, []);

  const again = () => { hush(); setResult(null); setProblem(""); setPhase("ready"); };
  async function start() {
    shut(); setProblem("");
    const mine = visit.current;
    try {
      const stream = await openMic();
      if (mine !== visit.current) return close(stream);
      mic.current = stream;
      take.current = record(stream);
    } catch (e) { return trouble(e); }
    setPhase("listening");
    timer.current = window.setTimeout(finish, TALK_LIMIT_MS);
  }
  async function finish() {
    const current = take.current;
    if (!current) return;
    take.current = null;
    clearTimeout(timer.current);
    await check(async () => {
      const audio = await current.stop();
      close(mic.current); mic.current = null;
      return [audio];
    });
  }
  async function check(sound: () => Promise<Blob[]>) {
    const mine = visit.current;
    setProblem(""); setPhase("checking");
    try {
      const all = await sound();
      const parts: Report[] = [];
      for (let i = 0; i < all.length; i += 3) { // three at a time
        parts.push(...await Promise.all(all.slice(i, i + 3).map((a) => send("/game/attempts", { language, mode: upload ? "upload" : "talk" }, a))));
        if (mine !== visit.current) return;
      }
      setResult(join(parts)); setPhase("result");
    } catch (e) { if (mine === visit.current) { trouble(e); setPhase("ready"); } }
  }

  const name = LANGUAGES[language].en;
  const percent = result && purity(result);
  return <>
    <header><button className="back" onClick={onExit} aria-label={t("ফিরে যান", "Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1>{upload ? t("রেকর্ডিং দিই", "Upload") : t("মন খুলে বলি", "Free talk")}</h1></header>
    {phase !== "result" && (upload
      ? <p className="lead">{t("তিন মিনিট পর্যন্ত একটা বাংলা রেকর্ডিং দিন। কতটা বাংলা, আর কোন শব্দগুলো ধার করা, দেখাব।", `Choose a ${name} recording of up to 3 minutes. See how much of it is ${name} and which words are borrowed.`)}</p>
      : <p className="line">{PROMPTS[prompt][roman ? "en" : language]}</p>)}
    {phase === "ready" && <>
      <div role="alert">{problem && <p className="problem">{t(...(PROBLEMS[problem] ?? PROBLEMS.other))}</p>}</div>
      {upload ? <>
        <label className="go pick">{t("রেকর্ডিং বেছে নিন", "Choose a recording")}
          <input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.opus" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) check(() => pieces(f)); }} /></label>
        <p className="small">{t("যাঁর গলা, তাঁর অনুমতি থাকলে তবেই দিন। রেকর্ডিংটা লেখায় বদলাতে Sarvam AI-এর কাছে যায়। এই অ্যাপ সেটা রাখে না।", "Only upload a voice you have permission to share. The recording goes to Sarvam AI to be turned into text. This app does not keep it.")}</p>
      </> : <>
        <button className="go" onClick={start}>{t("বলা শুরু করি", "Start talking")}</button>
        <button className="text" onClick={() => setPrompt((prompt + 1) % PROMPTS.length)}>{t("অন্য প্রশ্ন", "Another question")}</button>
      </>}</>}
    {phase === "listening" && <>
      <div className="time" aria-hidden="true"><i style={{ "--limit": `${TALK_LIMIT_MS}ms` } as CSSProperties} /></div>
      <p className="hint" aria-live="polite"><span className="dot" />{t("শুনছি… আধ মিনিট পর্যন্ত বলুন", "Listening… talk for up to half a minute")}</p>
      <button className="go" onClick={finish}>{t("বলা শেষ", "Done")}</button></>}
    {phase === "checking" && <p className="hint" aria-live="polite">{t("মিলিয়ে দেখছি…", "Checking…")}</p>}
    {phase === "result" && result && <>
      <div className="answer" aria-live="polite">
        {result.words === 0 ? <p>{t("কোনো কথা শোনা যায়নি।", "No words were heard.")}</p>
          : percent === null ? <p>{t("শতাংশ দেখাতে দশটার বেশি শব্দ লাগে। আরেকটু বলুন!", "It takes more than 10 words to show a percentage. Say a little more!")}</p>
          : <><p className="score">{num(percent)}%</p><p>{t(`বাংলা, মোট ${num(result.words)}টা শব্দের মধ্যে`, `${name}, out of ${result.words} words`)}</p></>}
        {result.known.length > 0 && <><p><b>{t("এগুলোর বাংলা নামও আছে", `These have a ${name} word too`)}</b></p>
          <ul className="swaps">{result.known.map((k) => <li key={k.id}>
            <span>{k.said}</span>
            <button onClick={() => say(k.native[0].text, language).catch(trouble)} aria-label={t(`${k.native[0].text}, শুনুন`, `Hear ${k.native[0].roman}`)}>{roman ? k.native[0].roman : k.native[0].text}</button>
            <b>{k.times > 1 ? `×${num(k.times)}` : ""}</b></li>)}</ul></>}
        {result.other.length > 0 && <p className="small">{t("আরও ইংরেজি শব্দ", "Other English words")}: {result.other.map((o) => o.said).join(", ")}</p>}
        {result.transcript && <p className="small">{t("শুনেছি", "Heard")}: {result.transcript}</p>}
      </div>
      <p className="small">{t("ধার করা শব্দ ভুল নয়, এটা শুধু মজার হিসেব। এর জন্য পয়েন্ট নেই।", "Borrowed words are not wrong. This is just for fun and earns no points.")}</p>
      <button className="go" onClick={again}>{upload ? t("আরেকটা দিই", "Try another one") : t("আবার বলি", "Talk again")}</button>
    </>}
  </>;
}
