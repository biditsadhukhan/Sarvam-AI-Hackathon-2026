"use client";
import { useEffect, useRef, useState } from "react";
import { facts } from "@/lib/health/lines";
import { clean, LONGEST_NAME, MOST, saidAll, TIMES, UNITS, type Field, type Found, type How, type Medicine, type Time, type Unit } from "@/lib/health/plan";
import { loadMessages, type Text } from "@/lib/messages";
import { PROBLEMS as SHARED } from "../game/shared";
import { shrink } from "../message/photo";
import { Onward } from "../Onward";
import { Prescription } from "../Sketch";
import { Steps } from "../Steps";
import { Top } from "../Top";
import { useSettings } from "../useSettings";
import { picture } from "./card";
import { Cover } from "./Cover";
import { TimeIcon } from "./Icons";
import { Talk, type Outcome } from "./Talk";

const PROBLEMS: Record<string, Text> = { ...SHARED, busy: "Too many requests at once. Wait a minute and try again.", bad_photo: "This photo could not be opened. Try a JPEG or PNG.", no_medicines: "No medicines were found in the photo. Try again closer up, in good light, or fill them in by hand." };
const TIME: Record<Time, Text> = { morning: "Morning", noon: "Noon", evening: "Evening", night: "Night" };
const UNIT: Record<Unit, Text> = { tablet: "Tablets", capsule: "Capsules", ml: "ml (syrup)", drops: "Drops", use: "Something else, such as a cream" };
const HOW: Record<How, Text> = { daily: "Every day", needed: "Only when needed", other: "Not every day, such as weekly" };
type Row = Found & { id: number; checked: boolean };
type Phase = "start" | "cover" | "reading" | "check" | "talk" | "plan";
let ids = 0;
const blank = (): Row => ({ id: ++ids, checked: false, name: "", unit: "tablet", how: "daily", doses: [0, 0, 0, 0], food: null, days: null, look: [], paper: "" });

/** From a prescription to a patient who can say when to take each medicine. */
export function Health() {
  const { language, t, num } = useSettings();
  const [phase, setPhase] = useState<Phase>("start"), [photo, setPhoto] = useState<Blob | null>(null), [rows, setRows] = useState<Row[]>([]), [outcome, setOutcome] = useState<Outcome | null>(null);
  const [problem, setProblem] = useState(""), [busy, setBusy] = useState(false), visit = useRef(0), title = useRef<HTMLHeadingElement>(null);
  const trouble = (e: unknown) => { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); };
  useEffect(() => { window.scrollTo(0, 0); title.current?.focus({ preventScroll: true }); }, [phase]);

  const go = (p: Phase) => { visit.current++; setProblem(""); setPhase(p); };
  async function open(file?: File | null) { if (!file) return; setProblem(""); try { setPhoto(await shrink(file)); go("cover"); } catch (e) { trouble(e); } }
  async function example() {
    setBusy(true); setProblem("");
    try { const r = await fetch("/samples/prescription.jpg"); if (!r.ok) throw 0; setPhoto(await r.blob()); go("cover"); } catch { setProblem("offline"); }
    setBusy(false);
  }
  async function read(covered: Blob) {
    go("reading");
    const mine = visit.current;
    try {
      const res = await fetch("/health/read", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: covered }).catch(() => { throw new Error("offline"); });
      const out = await res.json().catch(() => ({}));
      if (mine !== visit.current) return;
      if (!res.ok) throw new Error(out.error ?? "other");
      setRows((out.medicines as Found[]).map((m) => ({ ...m, id: ++ids, checked: false }))); go("check");
    } catch (e) { if (mine === visit.current) { go("start"); trouble(e); } }
  }
  /** Any change means that it has to be compared with the paper again. */
  const change = (id: number, next: Partial<Row>, field?: Field) => setRows((all) => all.map((r) => (r.id === id ? { ...r, checked: false, look: r.look.filter((f) => f !== field), ...next } : r)));
  const medicines = rows.map(clean).filter((m): m is Medicine => !!m), ready = rows.length > 0 && rows.every((r) => r.checked && clean(r));
  async function share() {
    setBusy(true); setProblem("");
    try {
      const file = new File([await picture(medicines, (await loadMessages(language))["My medicines"] ?? t("My medicines"), language, /* the patient's language, not the worker's */ getComputedStyle(document.body).fontFamily)], "medicines.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); }
    } catch (e) { trouble(e); }
    setBusy(false);
  }
  const alert = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>;

  if (phase === "start") return <main className="scene on-landing on-health">
    <Top at="health" />
    <section className="first with-sketch">
      <Prescription />
      <h1>{t("Turn a prescription into a talk your patient understands")}</h1>
      <ol className="steps">{(["Take a photo of the prescription", "Compare what was read with the paper", "A voice explains it in {language} and asks the patient to say it back"] as Text[]).map((x, i) => <li key={x}><b>{num(i + 1)}</b><span>{t(x)}</span></li>)}</ol>
      <div className="act">{alert}<div className="doors"><label className="main pick">{t("Take or choose a photo")}<input type="file" accept="image/*" onChange={(e) => { open(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <button className="text" disabled={busy} onClick={example}>{t("Try an example")}</button><button className="text" onClick={() => { setRows([blank()]); go("check"); }}>{t("Fill it in by hand")}</button></div>
        <p className="small">{t("The photo goes to Sarvam AI, which can keep it for up to 45 days. You can black out the patient's name first. This app keeps nothing.")}</p></div>
    </section>
  </main>;

  const heading: Record<Exclude<Phase, "start">, Text> = { cover: "Hide the patient's name", reading: "Reading the prescription…", check: "Is this what the paper says?", talk: "Hold the phone near the patient", plan: "The plan" };
  const back: Record<Exclude<Phase, "start">, Phase> = { cover: "start", reading: "start", check: "start", talk: "check", plan: "check" };
  return <main className={`scene on-health at-${phase}`}>
    <header><button className="back" onClick={() => go(back[phase])} aria-label={t("Back")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button><h1 className="quiet" ref={title} tabIndex={-1}>{t(heading[phase])}</h1></header>
    <Steps of={["Photo", "Check", "Talk", "Plan"]} at={{ cover: 0, reading: 0, check: 1, talk: 2, plan: 3 }[phase]} />
    {phase === "cover" && photo && <Cover photo={photo} onDone={read} onProblem={() => { go("start"); setProblem("bad_photo"); }} />}
    {phase === "reading" && <p className="hint" aria-live="polite">{t("This takes about ten seconds.")}</p>}

    {phase === "check" && <><p>{t("The app can misread handwriting. Compare every line with the paper, and ask the doctor if you cannot read it.")}</p>
      <div className="two"><div>
      {rows.map((r) => { const see = (f: Field) => (r.look.includes(f) ? "look" : undefined); return <section key={r.id} className={`rx ${r.checked ? "done" : ""}`}>
        <label className={`field ${see("name") ?? ""}`}>{t("Medicine")}<input value={r.name} maxLength={LONGEST_NAME} onChange={(e) => change(r.id, { name: e.target.value }, "name")} /></label>
        {r.paper && <p className="small">{t("On the paper")}: <b>{r.paper}</b></p>}
        <div className="pair"><label className="choice">{t("How often")}<select value={r.how} onChange={(e) => change(r.id, { how: e.target.value as How }, "when")}>{(Object.keys(HOW) as How[]).map((h) => <option key={h} value={h}>{t(HOW[h])}</option>)}</select></label>
          <label className="choice">{t("Kind")}<select value={r.unit} onChange={(e) => change(r.id, { unit: e.target.value as Unit })}>{UNITS.map((u) => <option key={u} value={u}>{t(UNIT[u])}</option>)}</select></label></div>
        {r.how === "daily" && <fieldset className={`doses ${see("when") ?? see("amount") ?? ""}`}><legend>{t("How much each time. 0 means none.")}</legend>{TIMES.map((time, i) => <label key={time} className={r.doses[i] > 0 ? "on" : ""}><TimeIcon time={time} /><span>{t(TIME[time])}</span>
          <input type="number" inputMode="decimal" min={0} max={50} step={.25} value={r.doses[i]} onFocus={(e) => e.target.select()} onChange={(e) => change(r.id, { doses: r.doses.map((d, j) => (j === i ? Number(e.target.value) : d)), look: r.look.filter((f) => f !== "when" && f !== "amount") })} /></label>)}</fieldset>}
        {r.how !== "other" && <div className="pair"><label className={`choice ${see("food") ?? ""}`}>{t("Food")}<select value={r.food ?? ""} onChange={(e) => change(r.id, { food: (e.target.value || null) as Medicine["food"] }, "food")}><option value="">{t("Not written")}</option><option value="before">{t("Before food")}</option><option value="after">{t("After food")}</option></select></label>
          <label className={`choice ${see("days") ?? ""}`}>{t("For how many days")}<input type="number" inputMode="numeric" min={1} max={365} placeholder={t("Not written")} value={r.days ?? ""} onChange={(e) => change(r.id, { days: e.target.value ? Number(e.target.value) : null }, "days")} /></label></div>}
        {r.look.length > 0 && <p className="warn">{t("The marked parts were not clear on the paper. Correct them, or ask the doctor.")}</p>}
        {!clean(r) && <p className="warn">{t("Fill in the name, and at least one time of day.")}</p>}
        <div className="ends"><label className="tick"><input type="checkbox" checked={r.checked} disabled={!clean(r)} onChange={(e) => change(r.id, { checked: e.target.checked })} /><span>{t("I compared this with the paper. It is right.")}</span></label>
          <button className="text" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>{t("Remove")}</button></div></section>; })}
      {rows.length < MOST && <button className="text" onClick={() => setRows([...rows, blank()])}>{t("Add a medicine")}</button>}</div><div className="pane">
      {alert}<p className="small">{t("The patient's voice goes to Sarvam AI to be turned into text, and this app does not keep it. Tell the patient, and start only if they agree.")}</p>
      <button className="main" disabled={!ready} onClick={() => { setOutcome(null); go("talk"); }}>{ready ? t("The patient agrees. Start talking in {language}") : t("Check every medicine first")}</button>
      <button className="wide" disabled={!ready} onClick={() => { setOutcome(null); go("plan"); }}>{t("Only make the plan")}</button></div></div></>}

    {phase === "talk" && <>{alert}<Talk medicines={medicines} onProblem={trouble} onEnd={(o) => { setOutcome(o); go("plan"); }} /></>}

    {phase === "plan" && <><div className="two"><div>
      {outcome && outcome.knows.includes(false) && <div className="note"><h2>{t("Explain these again yourself")}</h2><ul>{medicines.filter((_, i) => outcome.knows[i] === false).map((m) => <li key={m.name}>{m.name}</li>)}</ul></div>}
      {medicines.some((m) => m.how === "other") && <div className="note"><h2>{t("Not every day. Tell the patient which day")}</h2><ul>{medicines.filter((m) => m.how === "other").map((m) => <li key={m.name}>{m.name}</li>)}</ul></div>}
      {outcome && outcome.questions.length > 0 && <div className="note"><h2>{t("The patient asked, and the paper has no answer")}</h2><ul>{outcome.questions.map((q, i) => <li key={i}>“{q}”</li>)}</ul></div>}
      {outcome && saidAll(medicines, outcome.knows) && <p className="lead">{t("The patient said every medicine back correctly.")}</p>}
      <div className="plan">{medicines.map((m, i) => <section key={i} className="rx"><h2>{m.name}{outcome?.knows[i] && <span className="ok"> ✓</span>}</h2>
        {m.how === "daily" && <div className="doses" aria-hidden="true">{TIMES.map((time, j) => <div key={time} className={m.doses[j] ? "on" : ""}><TimeIcon time={time} /><b>{m.doses[j] ? m.unit === "use" ? "✓" : num(m.doses[j]) : "–"}</b></div>)}</div>}
        <ul className="facts">{facts(m, language).map((f) => <li key={f}>{f}</li>)}</ul></section>)}</div></div><div className="pane">
      {alert}<button className="main" disabled={busy} onClick={share}>{t("Save or send as a picture")}</button>
      <button className="wide" onClick={() => { setRows([]); setPhoto(null); setOutcome(null); go("start"); }}>{t("Next patient")}</button>
      <p className="small">{t("This helps you explain a prescription. It is not medical advice.")}</p></div></div>
      <Onward to="patient" /></>}
  </main>;
}
