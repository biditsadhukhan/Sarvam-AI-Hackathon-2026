"use client";
import { useEffect, useRef, useState } from "react";
import { askLink, phone, type Ask } from "@/lib/explain/link";
import type { Text } from "@/lib/messages";
import { PROBLEMS } from "../game/shared";
import { useSettings } from "../useSettings";
import { WayIcon } from "./Ways";

const ERRORS: Record<string, Text> = { ...PROBLEMS, bad_code: "This code is not right.", bad_number: "This is not an Indian mobile number.", too_late: "The agent rings people only from 9 in the morning to 8 in the evening, Indian time." };
const EVERY_MS = 20_000, MOST = 40;
/** Has the agent ring a real phone, for someone who has no smartphone. Shown only where the owner has set it up, and it works only with their code. */
export function Dial({ ask }: { ask: Ask }) {
  const { t } = useSettings(), [number, setNumber] = useState(""), [code, setCode] = useState(""), [knows, setKnows] = useState(false), [state, setState] = useState<"ready" | "dialling" | "ringing" | "missed" | "lost">("ready"), [problem, setProblem] = useState(""), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  async function post(fields: object, at = "") {
    const res = await fetch(`/agent/dial${at}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, ask: askLink(ask), ...fields }) }).catch(() => { throw new Error("offline"); }), out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error ?? "other");
    return out as { id?: string; state?: string; link?: string };
  }
  async function ring() {
    setProblem(""); setState("dialling");
    try {
      const { id } = await post({ number });
      if (!live.current) return;
      setState("ringing");
      for (let n = 0; n < MOST; n++) {
        await new Promise((r) => setTimeout(r, EVERY_MS));
        if (!live.current) return;
        const out = await post({ id }, "?result").catch(() => null); // one answer that is lost is no reason to stop looking
        if (out?.state === "done") { location.assign(`/listen#${out.link}`); return; }
        if (out?.state === "missed") return setState("missed");
      }
      setState("lost");
    } catch (e) { const m = (e as Error).message; if (live.current) { setProblem(ERRORS[m] ? m : "other"); setState("ready"); } }
  }
  const busy = state === "dialling" || state === "ringing";
  return <div className="give-dial"><h3>{t("Have it ring their phone")}</h3><p>{t("For someone without a smartphone. The agent calls them and talks to them, as on any phone call.")}</p>
    <div className="give-you"><label className="field">{t("Their mobile number")}<input type="tel" inputMode="tel" autoComplete="off" maxLength={20} disabled={busy} value={number} onChange={(e) => setNumber(e.target.value)} /></label>
      <label className="field">{t("Your code for calls")}<input type="password" autoComplete="off" maxLength={80} disabled={busy} value={code} onChange={(e) => setCode(e.target.value)} /></label></div>
    <label className="give-yes"><input type="checkbox" checked={knows} disabled={busy} onChange={(e) => setKnows(e.target.checked)} /><span>{t("They know me, and they agreed to get this call. The number and the call go to Sarvam AI.")}</span></label>
    {problem && <p className="problem" role="alert">{t(ERRORS[problem])}</p>}
    {busy ? <p className="hint" aria-live="polite"><span className="dot" />{t(state === "dialling" ? "Calling…" : "The agent is on the phone. Keep this page open: what they understood appears here.")}</p>
      : <><button className="main" disabled={!knows || !phone(number) || !code.trim()} onClick={ring}><WayIcon of="phone" /><span>{t("Call them now")}</span></button>
        {state !== "ready" && <p role="status">{t(state === "missed" ? "Nobody answered. Try again later, or send the link." : "The result did not come yet. You find the call in your Sarvam account.")}</p>}</>}</div>;
}
