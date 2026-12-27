"use client";
import { useEffect, useRef, useState } from "react";
import { close, openEar, openMic, record, send, untilSaid, type Ear } from "@/lib/game/mic";
import type { Language } from "@/lib/game/languages";
import { explain, line, type Line } from "@/lib/health/lines";
import type { Medicine } from "@/lib/health/plan";
import { VoiceGraph } from "../game/Scene";
import { follow } from "../follow";
import { useSettings } from "../useSettings";

type Turn = { who: "helper" | "patient"; text: string };
export type Outcome = { /** For each medicine: whether the patient said it back right. Null when that was not asked. */ knows: (boolean | null)[]; questions: string[] };
type Phase = "speaking" | "listening" | "thinking" | "stuck";
const THINK_MS = 1_800, SILENCE_MS = 12_000, TRIES = 2, QUESTIONS = 6;

/** Plays the helper's sentences through one element, which a phone unlocks on the first tap. */
function voice(language: Language) {
  const player = new Audio(), had = new Map<string, Promise<string>>();
  const get = (body: { line: Line } | { medicine: Medicine }) => {
    const key = JSON.stringify(body);
    if (!had.has(key)) {
      const made = fetch("/health/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, language }) }).catch(() => { throw new Error("offline"); })
        .then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "other"); return URL.createObjectURL(await r.blob()); });
      made.catch(() => had.delete(key)); had.set(key, made);
    }
    return had.get(key)!;
  };
  return { get, async play(body: { line: Line } | { medicine: Medicine }) {
    player.src = await get(body);
    await new Promise<void>((done, no) => { player.onended = player.onpause = () => done(); player.onerror = () => no(new Error("other")); player.play().catch(no); });
  }, stop() { player.pause(); for (const u of had.values()) u.then(URL.revokeObjectURL, () => {}); } };
}

/**
 * A conversation with the patient: it explains each medicine, asks when they will take it, explains again if that was not right, and then takes
 * questions. The microphone is only recorded while it is the patient's turn.
 */
export function Talk({ medicines, onEnd, onProblem }: { medicines: Medicine[]; onEnd: (o: Outcome) => void; onProblem: (e: unknown) => void }) {
  const { language, t, num } = useSettings();
  const [phase, setPhase] = useState<Phase>("speaking"), [turns, setTurns] = useState<Turn[]>([]), [at, setAt] = useState(0), [stream, setStream] = useState<MediaStream | null>(null);
  const live = useRef(true), early = useRef(false), list = useRef<HTMLOListElement>(null), result = useRef<Outcome>({ knows: medicines.map(() => null), questions: [] }), stopAll = useRef(() => {}), end = useRef<HTMLDivElement>(null);
  const finish = () => { stopAll.current(); onEnd(result.current); };

  useEffect(() => {
    live.current = true;
    let mic: MediaStream | null = null, ear: Ear | null = null, gone = false;
    const helper = voice(language), on = () => live.current && !gone;
    stopAll.current = () => { gone = true; helper.stop(); ear?.close(); close(mic); };
    const add = (who: Turn["who"], text: string) => setTurns((x) => [...x, { who, text }]);
    const tell = async (l: Line) => { if (!on()) return; add("helper", line(l, language)); setPhase("speaking"); await helper.play({ line: l }); };
    const teach = async (m: Medicine) => { if (!on()) return; add("helper", explain(m, language)); setPhase("speaking"); await helper.play({ medicine: m }); };
    /** What the patient says next, or null when there was nothing to hear. */
    const listen = async (about?: number) => {
      if (!on()) return null;
      setPhase("listening"); early.current = false;
      const take = record(mic!), said = await untilSaid(ear!, SILENCE_MS, THINK_MS, () => on() && !early.current), audio = await take.stop();
      if (!on() || (!said && !early.current)) return null;
      setPhase("thinking");
      const out = await send("/health/answer", { language, medicines: JSON.stringify(medicines), ...(about === undefined ? {} : { about: String(about) }) }, audio).catch((e) => { if ((e as Error).message === "bad_audio") return { heard: "" }; throw e; });
      if (!on() || !out.heard) return null;
      add("patient", out.heard);
      return out as { heard: string; right?: boolean; about?: string; which?: number[] };
    };
    (async () => {
      mic = await openMic();
      if (!on()) return close(mic);
      ear = openEar(mic); setStream(mic);
      for (const l of ["ask", "right", "again"] as const) helper.get({ line: l }).catch(() => {});
      await tell("hello");
      for (const [i, m] of medicines.entries()) {
        if (!on()) return;
        setAt(i); if (medicines[i + 1]) helper.get({ medicine: medicines[i + 1] }).catch(() => {});
        await teach(m);
        if (m.how !== "daily") continue;
        await tell("ask");
        result.current.knows[i] = false;
        for (let n = 0; n < TRIES && on(); n++) {
          let out = await listen(i);
          if (!out && on()) { await tell("miss"); out = await listen(i); }
          if (!on()) return;
          if (out?.right) { result.current.knows[i] = true; await tell("right"); break; }
          if (n === TRIES - 1) { await tell("later"); break; }
          await tell("again"); await teach(m); await tell("ask");
        }
      }
      setAt(medicines.length);
      for (let n = 0; n < QUESTIONS && on(); n++) {
        await tell("questions");
        const out = await listen();
        if (!out || out.about === "done") break;
        if (out.about === "medicine") for (const i of out.which ?? []) await teach(medicines[i]);
        else { result.current.questions.push(out.heard); await tell("unknown"); }
      }
      await tell("bye");
      if (on()) finish();
    })().catch((e) => { if (on()) { stopAll.current(); onProblem(e); setPhase("stuck"); } });
    // Leaving the page, or a call coming in, must not leave the microphone on.
    const hidden = () => { if (document.hidden && on()) { stopAll.current(); setPhase("stuck"); } };
    document.addEventListener("visibilitychange", hidden);
    return () => { live.current = false; document.removeEventListener("visibilitychange", hidden); stopAll.current(); };
  }, []);
  useEffect(() => { follow(list.current, end.current); }, [turns, phase]);

  return <div className="two"><div><p className="small">{at < medicines.length ? t("Medicine {n} of {all}", { n: num(at + 1), all: num(medicines.length) }) : t("Questions")}</p>
    <ol className="chat" ref={list}>{turns.map((x, i) => <li key={i} className={x.who}><small>{x.who === "helper" ? t("Voice helper") : t("Patient")}</small><p>{x.text}</p></li>)}</ol></div>
    <div className="desk pane" ref={end}>
      {phase === "listening" && <VoiceGraph stream={stream} />}
      <p className="hint" aria-live="polite">{phase === "listening" ? <><span className="dot" />{t("The patient's turn. Listening…")}</> : phase === "speaking" ? t("The helper is speaking…") : phase === "thinking" ? t("Checking…") : t("The conversation stopped.")}</p>
      {phase === "listening" && <button className="main" onClick={() => { early.current = true; }}>{t("They have answered")}</button>}
      <button className={phase === "stuck" ? "main" : "text"} onClick={finish}>{t("Go to the plan")}</button></div></div>;
}
