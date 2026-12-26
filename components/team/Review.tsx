"use client";
import { useEffect, useState } from "react";
import { entries, type List } from "@/lib/explain/find";
import { LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";
import { cleanName } from "@/lib/game/player";
import { better, idOf, type Answer } from "@/lib/review";

const KEY = "akshara-review", LISTS: { list: List; title: string; ask: string }[] = [
  { list: "health", title: "Health", ask: "Would a patient in a village know this word, and does it mean the same?" },
  { list: "insurance", title: "Insurance", ask: "Would someone buying their first policy understand this, and is it true?" }];
const OPEN = LANGUAGE_LIST.filter((l) => LISTS.some(({ list }) => entries(l, list).length));
type Kept = { name: string; language: Language; answers: Record<string, Answer> };

/** For a speaker who knows the field. In English, like the speech test. The answers stay in this browser until they send the file. */
export function Review() {
  const [kept, setKept] = useState<Kept>({ name: "", language: OPEN[0], answers: {} }), { name, language, answers } = kept;
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? ""); if (x?.answers && OPEN.includes(x.language)) setKept(x); } catch {} }, []);
  const keep = (next: Partial<Kept>) => setKept((old) => { const now = { ...old, ...next }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {} return now; });
  const id = (list: List, e: Parameters<typeof idOf>[1]) => `${language} ${idOf(list, e)}`;
  const all = LISTS.flatMap(({ list }) => entries(language, list).map((e) => ({ list, e }))), given = all.flatMap(({ list, e }) => answers[id(list, e)] ?? []);
  const unfinished = given.filter((a) => a.verdict === "changed" && !better(a.easy, language)).length, ready = !!cleanName(name) && given.length > 0 && !unfinished;
  const file = JSON.stringify({ reviewer: cleanName(name), language, answers: given }, null, 1);

  return <main className="scene bench">
    <h1>Check our words</h1>
    <p>For people who speak the language well and know health work or insurance. Read each pair as if you were talking to the listener. Skip what you are not sure about.</p>
    <div className="tabs">{OPEN.map((l) => <button key={l} aria-pressed={l === language} onClick={() => keep({ language: l })}>{LANGUAGES[l].en}</button>)}</div>
    <label className="field">Your name, which will be public in the project<input value={name} maxLength={20} autoComplete="name" onChange={(e) => keep({ name: e.target.value })} /></label>
    <p aria-live="polite"><b>{given.length} of {all.length} answered.</b>{unfinished > 0 && ` ${unfinished} corrected without a usable new word: it needs the ${LANGUAGES[language].en} word and how to read it, without numbers.`}</p>
    {LISTS.map(({ list, title, ask }) => entries(language, list).length > 0 && <section key={list}><h2>{title}</h2><p className="small">{ask}</p>
      <ul>{entries(language, list).map((e) => {
        const k = id(list, e), a = answers[k], base = { list, hard: e.hard[0], was: e.easy.text };
        const set = (more: Pick<Answer, "verdict"> & Partial<Answer>) => keep({ answers: { ...answers, [k]: { ...base, ...more } } });
        return <li key={k}><span lang={LANGUAGES[language].tag}>{e.hard.join(", ")}</span><strong lang={LANGUAGES[language].tag}>{e.easy.text}</strong><span>{e.easy.roman} · {e.reviewer ? `checked by ${e.reviewer}` : "not checked"}</span>
          <div className="tabs"><button aria-pressed={a?.verdict === "right"} onClick={() => set({ verdict: "right" })}>Right</button>
            <button aria-pressed={a?.verdict === "changed"} onClick={() => set({ verdict: "changed", easy: a?.easy ?? e.easy })}>Correct it</button>
            <button aria-pressed={a?.verdict === "wrong"} onClick={() => set({ verdict: "wrong" })}>Wrong</button>
            {a && <button onClick={() => { const rest = { ...answers }; delete rest[k]; keep({ answers: rest }); }}>Clear</button>}</div>
          {a?.verdict === "changed" && <><label className="field">Easier word<input lang={LANGUAGES[language].tag} value={a.easy?.text ?? ""} maxLength={120} onChange={(x) => set({ verdict: "changed", easy: { text: x.target.value, roman: a.easy?.roman ?? "" } })} /></label>
            <label className="field">In English letters<input value={a.easy?.roman ?? ""} maxLength={160} onChange={(x) => set({ verdict: "changed", easy: { text: a.easy?.text ?? "", roman: x.target.value } })} /></label></>}
          {a?.verdict === "wrong" && <label className="field">What is wrong with it?<input value={a.note ?? ""} maxLength={200} onChange={(x) => set({ verdict: "wrong", note: x.target.value })} /></label>}
        </li>; })}</ul></section>)}
    {ready ? <a className="main link" download={`akshara-review-${language}.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(file)}`}>Save the file</a>
      : <p>{!cleanName(name) ? "Write your name at the top to save your answers." : "Answer at least one, and finish your corrections, to save the file."}</p>}
    <p className="small">Send the file to the Akshara team. Until then your answers are only in this browser.</p>
  </main>;
}
