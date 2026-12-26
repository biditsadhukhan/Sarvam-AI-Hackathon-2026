"use client";
import { useEffect, useRef, useState } from "react";
import { hush } from "@/lib/audio";
import { PROBLEMS } from "../game/shared";
import { useSettings } from "../useSettings";

/** A message that is clear now is worth sending: Bulbul reads it out, for people who would rather listen than read. */
export function Note({ text }: { text: string }) {
  const { language, t } = useSettings(), [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [note, setNote] = useState<{ file: File; url: string } | null>(null), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => () => { if (note) URL.revokeObjectURL(note.url); }, [note]);

  async function make() {
    setBusy(true); setProblem(""); hush();
    try {
      const res = await fetch("/explain/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, text: text.slice(0, 900) }) }).catch(() => { throw new Error("offline"); });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "other");
      const file = new File([await res.blob()], "message.mp3", { type: "audio/mpeg" });
      if (live.current) setNote({ file, url: URL.createObjectURL(file) });
    } catch (e) { const m = (e as Error).message; if (live.current) setProblem(PROBLEMS[m] ? m : "other"); }
    if (live.current) setBusy(false);
  }
  const share = note && typeof navigator.canShare === "function" && navigator.canShare({ files: [note.file] });
  return <section className="note"><h2>{t("Send it as a voice note")}</h2>
    {!note ? <><p className="small">{t("Your message, read out loud, to send to someone who would rather listen than read.")}</p>
      <button className="wide" disabled={busy} onClick={make} aria-live="polite">{t(busy ? "Making it…" : "Make a voice note")}</button></>
      : <><audio controls src={note.url} />
        {share ? <button className="wide" onClick={() => navigator.share({ files: [note.file] }).catch(() => {})}>{t("Share the voice note")}</button> : <a className="wide link" href={note.url} download={note.file.name}>{t("Save the voice note")}</a>}
        <p className="small">{t("Bulbul's voice, not yours. Listen to all of it before you send it.")}</p></>}
    {problem && <p className="problem" role="alert">{t(PROBLEMS[problem])}</p>}</section>;
}
