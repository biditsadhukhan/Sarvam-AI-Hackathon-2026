"use client";
import { useEffect, useRef, useState } from "react";
import type { Item } from "@/lib/game/judge";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import { close, openMic, record, send } from "@/lib/game/mic";

type Heard = { text: string; right: boolean };
type Try = { item: string; said: "native" | "borrowed"; hinted: Heard; plain: Heard; game?: boolean };
/** Day-one check: does Saaras hear each native word, and does the game reject the borrowed one? Only the text is kept, in this browser. */
export function SpeechTest({ language, items }: { language: Language; items: Item[] }) {
  const KEY = `borno-khata-speech-test${language === "bn" ? "" : `-${language}`}`;
  const [tries, setTries] = useState<Try[]>([]);
  const [on, setOn] = useState("");
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const mic = useRef<MediaStream | null>(null);
  const take = useRef<ReturnType<typeof record> | null>(null);
  const timer = useRef(0);
  useEffect(() => {
    try { setTries(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch {}
    return () => { clearTimeout(timer.current); close(mic.current); };
  }, []);
  const keep = (next: Try[]) => { setTries(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} };

  async function start(item: Item, said: Try["said"]) {
    setProblem("");
    try { mic.current = await openMic(); } catch { return setProblem("The microphone did not open."); }
    take.current = record(mic.current);
    setOn(`${item.id}-${said}`);
    timer.current = window.setTimeout(() => stop(item, said), 10_000);
  }
  async function stop(item: Item, said: Try["said"]) {
    const current = take.current;
    if (!current) return;
    take.current = null;
    clearTimeout(timer.current);
    const audio = await current.stop();
    close(mic.current);
    setOn(""); setBusy(`${item.id}-${said}`);
    try {
      const out = await send("/game/speech-test/check", { language, itemId: item.id }, audio);
      setTries((old) => { const next = [...old, { item: item.id, said, ...out }]; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} return next; });
    } catch (e) { setProblem(`Not checked: ${(e as Error).message}`); }
    setBusy("");
  }

  const agrees = (x: Try, how: "hinted" | "plain") => x[how].right === (x.said === "native");
  const tally = (how: "hinted" | "plain") => `${tries.filter((x) => agrees(x, how)).length} of ${tries.length}`;
  const judged = tries.filter((x) => x.game !== undefined);
  return (
    <main className="scene bench">
      <h1>Speech test: {LANGUAGES[language].en}</h1>
      <p>Say the native word, then the borrowed one, for each item. The target is that the game is right at least 9 times in 10. Recordings go to Sarvam and are not kept.</p>
      <p><b>The game: {judged.filter((x) => x.game === (x.said === "native")).length} of {judged.length} right.</b> With word hints: {tally("hinted")} right. Without: {tally("plain")} right.</p>
      {tries.length > 0 && <p><a download="speech-test.json" href={`data:application/json,${encodeURIComponent(JSON.stringify(tries, null, 1))}`}>Download results</a> · <button className="text" onClick={() => keep([])}>Clear</button></p>}
      <div role="alert">{problem && <p className="problem">{problem}</p>}</div>
      <ul>{items.map((item) => (
        <li key={item.id}>
          <strong>{item.native.map((f) => f.text).join(" / ")}</strong><span>{item.id} · {item.difficulty} · {item.reviewer ? `reviewed by ${item.reviewer}` : "not reviewed"}</span>
          <div className="tabs">{(["native", "borrowed"] as const).map((said) => { const k = `${item.id}-${said}`; return (
            <button key={k} aria-pressed={on === k} disabled={(!!on && on !== k) || !!busy} onClick={() => (on === k ? stop(item, said) : start(item, said))}>
              {on === k ? "Stop" : busy === k ? "Checking…" : `Say ${said === "native" ? item.native[0].text : item.borrowed[0]}`}</button>); })}</div>
          {tries.filter((x) => x.item === item.id).map((x, i) => (
            <span key={i}>Said {x.said}. Hints: “{x.hinted.text}” {agrees(x, "hinted") ? "✓" : "✗"} No hints: “{x.plain.text}” {agrees(x, "plain") ? "✓" : "✗"}</span>))}
        </li>))}</ul>
    </main>
  );
}
