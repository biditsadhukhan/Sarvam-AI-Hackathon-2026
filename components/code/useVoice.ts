"use client";
import { useEffect, useRef, useState } from "react";
import { hush, play } from "@/lib/audio";
import { close, openEar, openMic, record, untilSaid, type Ear } from "@/lib/game/mic";
import type { Language } from "@/lib/game/languages";

export type Fields = Record<string, string | Blob>;
/** One call to the code reader. Throws the name of the problem. */
export async function tell(fields: Fields): Promise<Response> {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) if (typeof v === "string") form.set(k, v); else form.set(k, v, "say");
  const res = await fetch("/code/tell", { method: "POST", body: form }).catch(() => { throw new Error("offline"); });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "other");
  return res;
}
const clips = new Map<string, Promise<string>>();
const clip = (text: string, language: Language) => {
  const key = language + text, had = clips.get(key);
  if (had) return had;
  const made = tell({ step: "say", language, text }).then((r) => r.blob()).then((b) => URL.createObjectURL(b));
  made.catch(() => clips.delete(key));
  clips.set(key, made);
  return made;
};

/** Reads texts out one after another and says which one it is at. The next is fetched while one plays, so that there is no gap. */
export function useReader(language: Language) {
  const [at, setAt] = useState(-1), turn = useRef(0);
  const stop = () => { turn.current++; hush(); setAt(-1); };
  useEffect(() => stop, []);
  async function read(texts: string[], on?: (i: number) => void) {
    stop();
    const mine = turn.current;
    try {
      for (let i = 0; i < texts.length; i++) {
        setAt(i); on?.(i);
        const now = clip(texts[i], language);
        if (texts[i + 1]) clip(texts[i + 1], language).catch(() => {});
        await play(() => now);
        if (mine !== turn.current) return;
      }
    } finally { if (mine === turn.current) setAt(-1); }
  }
  return { at, read, stop };
}

/** Listens until the speaker pauses, or taps that they are done. */
export function useListen() {
  const [stream, setStream] = useState<MediaStream | null>(null), off = useRef(() => {}), early = useRef(false);
  useEffect(() => { const hidden = () => { if (document.hidden) off.current(); }; document.addEventListener("visibilitychange", hidden); return () => { document.removeEventListener("visibilitychange", hidden); off.current(); }; }, []);
  /** The recording, or null when it was cut off. */
  async function listen(pauseMs = 1800, silenceMs = 12_000): Promise<Blob | null> {
    off.current(); hush();
    let gone = false, ear: Ear | null = null;
    const mic = await openMic();
    ear = openEar(mic); early.current = false;
    off.current = () => { gone = true; ear?.close(); close(mic); setStream(null); };
    setStream(mic);
    const take = record(mic), spoke = await untilSaid(ear, silenceMs, pauseMs, () => !gone && !early.current), audio = await take.stop();
    if (gone) return null;
    off.current();
    if (!spoke && !early.current) throw new Error("bad_audio");
    return audio;
  }
  return { stream, listen, done: () => { early.current = true; }, cut: () => off.current() };
}
