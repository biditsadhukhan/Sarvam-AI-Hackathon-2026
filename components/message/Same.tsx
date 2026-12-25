"use client";
import { useEffect, useRef, useState } from "react";
import { LANGUAGES } from "@/lib/game/languages";
import type { Same as Found } from "@/lib/message/ask";
import { english } from "@/lib/message/text";
import type { Text } from "@/lib/messages";
import { PROBLEMS as SHARED } from "../game/shared";
import { useSettings } from "../useSettings";

const PROBLEMS: Record<string, Text> = { ...SHARED, too_many: "This message has too many sentences to compare. Check it in parts." };

/** Compares the first version of a message with the latest: both in English, and what the new one may no longer say. */
export function Same({ before, now }: { before: string; now: string }) {
  const { screens, language, t } = useSettings();
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [found, setFound] = useState<Found | null>(null);
  const here = screens === "en" ? "en" : LANGUAGES[screens].tag, gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);

  async function compare() {
    setBusy(true); setProblem("");
    try {
      const res = await fetch("/explain/same", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language, before, now }) }).catch(() => { throw new Error("offline"); });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error ?? "other");
      if (!gone.current) setFound(out);
    } catch (e) { const m = (e as Error).message; if (!gone.current) setProblem(PROBLEMS[m] ? m : "other"); }
    if (!gone.current) setBusy(false);
  }

  return <section className="same"><h2>{t("Does it still say the same?")}</h2>
    {found ? <div aria-live="polite">
      {found.lost.length ? <><p>{t("The new message may have lost or changed this:")}</p>
        <ul className="points">{found.lost.map((s, i) => <li key={i}><svg className="no" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg><span lang={english(s) ? "en" : LANGUAGES[language].tag}>{s}</span></li>)}</ul></>
        : <p>{t("We found nothing lost.")}</p>}
      <dl lang="en"><div><dt lang={here}>{t("Your first message, in English")}</dt><dd>{found.before}</dd></div><div><dt lang={here}>{t("Your message now, in English")}</dt><dd>{found.now}</dd></div></dl>
      <p className="small">{t("AI compared and translated these, and can miss things. Read both yourself before you send it.")}</p>
    </div> : <>
      <p className="small">{t("Simpler words can drop something important. Compare your first message with this one, in English.")}</p>
      {problem && <p className="problem" role="alert">{t(PROBLEMS[problem])}</p>}
      <button className="wide" disabled={busy} onClick={compare} aria-live="polite">{busy ? t("Comparing…") : t("Compare them")}</button></>}
  </section>;
}
