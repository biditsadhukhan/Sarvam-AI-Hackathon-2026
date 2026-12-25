"use client";
import { useEffect, useRef, useState } from "react";
import { hush } from "@/lib/audio";
import { nameIn, type Language } from "@/lib/game/languages";
import { close, openMic, record } from "@/lib/game/mic";
import { pieces } from "@/lib/game/pieces";
import { TALK_LIMIT_MS } from "@/lib/game/report";
import type { Text } from "@/lib/messages";
import type { Filled } from "@/lib/message/ask";
import { english, fit } from "@/lib/message/text";
import { NumberLine, VoiceGraph } from "../game/Scene";
import { PROBLEMS as SHARED } from "../game/shared";
import { pick, useSettings } from "../useSettings";
import { shrink } from "./photo";

export const PROBLEMS: Record<string, Text> = { ...SHARED,
  bad_photo: "This photo could not be opened. Try a JPEG or PNG.",
  no_text: "No words were found in the photo. Try again closer up, in good light.",
};
type Doing = "nothing" | "photo" | "agree" | "listening" | "reading" | "writing" | "putting";
const NOW: Partial<Record<Doing, Text>> = { reading: "Reading the page…", writing: "Writing down your message…", putting: "Putting it in {language}…" };

async function ask(fields: Record<string, string | Blob>): Promise<Filled & { from?: "english" | "letters" }> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (typeof v === "string") form.set(k, v); else form.set(k, v, "file");
  let res: Response;
  try { res = await fetch("/explain/read", { method: "POST", body: form }); } catch { throw new Error("offline"); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "other");
  return out;
}

/**
 * Three ways to fill the message box besides typing: a photo of a leaflet, speaking, and putting a text typed in English letters into the language.
 * `onText` gets the whole new message, and the English it was translated from when there was one.
 */
export function Fill({ text, agreed, onAgree, onText }: { text: string; agreed: boolean; onAgree: () => void; onText: (text: string, english?: string) => void }) {
  const { screens, language, t, num } = useSettings();
  const [doing, setDoing] = useState<Doing>("nothing");
  const [problem, setProblem] = useState("");
  const [notes, setNotes] = useState<Text[]>([]);
  const [looks, setLooks] = useState<Language | null>(null);
  const mic = useRef<MediaStream | null>(null), take = useRef<ReturnType<typeof record> | null>(null), timer = useRef(0);
  const visit = useRef(0); // goes up when something is dropped, so that late answers are too
  const box = useRef(text); box.current = text; // what the box holds when an answer comes

  function shut() {
    visit.current++;
    clearTimeout(timer.current);
    take.current?.stop(); take.current = null;
    close(mic.current); mic.current = null;
  }
  useEffect(() => {
    const hidden = () => { if (document.hidden && mic.current) { shut(); setDoing("nothing"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { document.removeEventListener("visibilitychange", hidden); shut(); };
  }, []);

  async function work(as: Doing, note: Text, make: () => Promise<Awaited<ReturnType<typeof ask>>>, whole = false) {
    const mine = visit.current;
    setProblem(""); setNotes([]); setLooks(null); setDoing(as);
    try {
      const out = await make();
      if (mine !== visit.current) return;
      const had = whole ? "" : box.current.trim(), all = fit(had ? `${had}\n${out.text}` : out.text);
      onText(all.text, out.from === "english" ? box.current : undefined);
      setNotes([note, ...(out.cut || all.cut ? ["Only the first part fits. Check the rest as a second message." as const] : [])]);
      setLooks(out.looks ?? null);
    } catch (e) {
      if (mine !== visit.current) return;
      const m = (e as Error).message;
      setProblem(PROBLEMS[m] ? m : "other");
    }
    setDoing("nothing");
  }
  const photo = (file: File) => work("reading", "This came from the photo. Compare it with the leaflet before you use it.", async () => ask({ language, photo: await shrink(file) }));
  const put = () => work("putting", "Changed by AI. Read it through before you use it.", () => ask({ language, text }), true);
  async function talk() {
    shut(); hush(); setProblem(""); setNotes([]);
    const mine = visit.current;
    try {
      const stream = await openMic();
      if (mine !== visit.current) return close(stream);
      mic.current = stream; take.current = record(stream);
    } catch { setProblem("no_mic"); return setDoing("nothing"); }
    setDoing("listening");
    timer.current = window.setTimeout(done, TALK_LIMIT_MS);
  }
  function done() {
    const current = take.current;
    if (!current) return;
    take.current = null;
    clearTimeout(timer.current);
    work("writing", "Written from what you said, without the ums and slips. Read it through.", async () => {
      const audio = await current.stop();
      close(mic.current); mic.current = null;
      const [sound] = await pieces(audio, 30).catch(() => [audio]); // Dictate takes 30 seconds
      return ask({ language, audio: sound });
    });
  }

  return <div className="fill">
    {doing === "nothing" && <div className="ways">
      <button className="text" onClick={() => { setProblem(""); setDoing("photo"); }}>{t("Photo of a leaflet")}</button>
      <button className="text" onClick={() => (agreed ? talk() : (setProblem(""), setDoing("agree")))}>{t("Say it instead of typing")}</button>
      {english(text) && <button className="text" onClick={put}>{t("Put it in {language}")}</button>}</div>}
    {doing === "photo" && <div className="step">
      <p>{t("The photo goes to Sarvam AI, which can keep it for up to 45 days. Use printed pages only, never one with a patient's name or details.")}</p>
      <div className="ways"><label className="wide pick">{t("I understand, choose a photo")}
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) photo(f); }} /></label>
        <button className="text" onClick={() => setDoing("nothing")}>{t("Not now")}</button></div></div>}
    {doing === "agree" && <div className="step">
      <p>{t("I am 18 or older, or my parent has agreed. The recording and its text go to Sarvam AI. This app keeps neither.")}</p>
      <div className="ways"><button className="wide" onClick={() => { onAgree(); talk(); }}>{t("I agree, start talking")}</button>
        <button className="text" onClick={() => setDoing("nothing")}>{t("Not now")}</button></div></div>}
    {doing === "listening" && <div className="step">
      <VoiceGraph stream={mic.current} /><NumberLine ms={TALK_LIMIT_MS} num={num} />
      <p className="hint" aria-live="polite"><span className="dot" />{t("Listening… say your message")}</p>
      <button className="wide" onClick={done}>{t("Done")}</button></div>}
    <div aria-live="polite">{NOW[doing] && <p className="hint">{t(NOW[doing])}</p>}
      {notes.map((n) => <p key={n} className="small">{t(n)}</p>)}
      {looks && looks !== language && <p className="small">{t("This looks like {other}, not {language}.", { other: nameIn(screens, looks) })} <button className="plain" onClick={() => { pick(looks, screens).catch(() => setProblem("offline")); }}>{t("Change to {other}", { other: nameIn(screens, looks) })}</button></p>}</div>
    {problem && <p className="problem" role="alert">{t(PROBLEMS[problem])}</p>}
  </div>;
}
