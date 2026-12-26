"use client";
import { useEffect, useState } from "react";
import { topic } from "@/lib/explain/topics";
import { LANGUAGES } from "@/lib/game/languages";
import { useDeck } from "../practice/useDeck";

/** For a test with real people (docs/user-test.md): the first tries of this browser as lines for a spreadsheet. Nothing is sent. */
export function Results() {
  const [deck] = useDeck(), [who, setWho] = useState(""), [device, setDevice] = useState(""), [copied, setCopied] = useState("");
  useEffect(() => { setDevice(navigator.userAgent); }, []);
  const cell = (x: string | number) => { const s = String(x).replace(/\s+/g, " "); return /^[=+\-@]/.test(s) ? `'${s}` : s; }; // a spreadsheet would run a cell that begins like this
  const rows = (deck?.firsts ?? []).map((f, i) => [who.trim() || "?", i + 1, f.day, LANGUAGES[f.language]?.en ?? f.language, f.listener, (f.topic && topic(f.topic, f.listener)?.title) || "own topic", f.hard, device].map(cell).join("\t"));
  const table = [["person", "try", "day", "language", "listener", "topic", "hard words", "device"].join("\t"), ...rows].join("\n");
  async function copy() { try { await navigator.clipboard.writeText(table); setCopied("Copied. Paste it into a spreadsheet."); } catch { setCopied("Copying did not work. Select the text above instead."); } }
  return <main className="scene bench">
    <h1>Test results</h1>
    <p>The first tries kept in this browser, oldest first: how many hard words each had. The example is never counted, and what was said is not kept.</p>
    <label className="field">Number of the person, such as P1. Not their name<input value={who} maxLength={10} onChange={(e) => setWho(e.target.value)} /></label>
    {rows.length ? <><label className="field">Results<textarea readOnly rows={8} value={table} /></label><button className="main" onClick={copy}>Copy</button></>
      : <p>{deck ? "No first tries yet. Explain something on the home page first." : ""}</p>}
    <p aria-live="polite">{copied}</p>
  </main>;
}
