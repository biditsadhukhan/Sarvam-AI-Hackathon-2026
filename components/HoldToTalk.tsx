"use client";
import { useEffect, useRef, useState } from "react";
import { hush } from "@/lib/audio";
import type { Language } from "@/lib/game/languages";

const MAX_MS = 25_000;

/** The microphone is open only while the button is held. Letting go, leaving the page or 25 seconds closes it. */
export function HoldToTalk({ language, label, holding, busy, onText, onProblem }: {
  language: Language; label: string; holding: string; busy: string;
  onText: (t: string) => void; onProblem: (code: string) => void;
}) {
  const [state, setState] = useState<"idle" | "on" | "busy">("idle");
  const held = useRef(false);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef(0);

  function release() {
    held.current = false;
    clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  useEffect(() => {
    const off = () => release();
    const hidden = () => document.hidden && release();
    window.addEventListener("blur", off);
    document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("blur", off); document.removeEventListener("visibilitychange", hidden); recorder.current && (recorder.current.onstop = null); release(); };
  }, []);

  async function press() {
    if (held.current || state !== "idle") return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return onProblem("no_mic");
    held.current = true;
    hush();
    let s: MediaStream;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { held.current = false; return onProblem("no_mic"); }
    // Let go while the phone was still asking for permission: close it again.
    if (!held.current) { s.getTracks().forEach((t) => t.stop()); return onProblem("hold_again"); }
    stream.current = s;
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(s, type ? { mimeType: type } : undefined);
    const parts: Blob[] = [];
    const began = Date.now();
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = async () => {
      if (Date.now() - began < 700) { setState("idle"); return onProblem("too_short"); }
      setState("busy");
      try {
        const kind = (rec.mimeType || "audio/webm").split(";")[0];
        const res = await fetch(`/api/listen?language=${language}`, { method: "POST", headers: { "Content-Type": kind }, body: new Blob(parts, { type: kind }) });
        const out = await res.json();
        if (!res.ok) onProblem(out.error); else if (out.text) onText(out.text); else onProblem("heard_nothing");
      } catch { onProblem("offline"); }
      setState("idle");
    };
    recorder.current = rec;
    rec.start();
    setState("on");
    timer.current = window.setTimeout(release, MAX_MS);
  }

  return (
    <button type="button" className={`talk ${state}`} disabled={state === "busy"}
      onPointerDown={(e) => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); press(); } }}
      onPointerUp={release} onPointerCancel={release} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (!e.repeat && (e.key === " " || e.key === "Enter")) { e.preventDefault(); press(); } }}
      onKeyUp={release} onBlur={release}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
      <span aria-live="polite">{state === "on" ? holding : state === "busy" ? busy : label}</span>
    </button>
  );
}
