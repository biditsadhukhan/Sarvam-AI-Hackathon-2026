"use client";
import { useEffect, useRef, useState } from "react";
import { toPoints, tooMany } from "@/lib/agent/points";
import { hush } from "@/lib/audio";
import { takes, wordsFor } from "@/lib/explain/draft";
import { askLink, canAsk, flat, LONGEST_NAME, MOST_POINTS, open, phone, words, type Ask } from "@/lib/explain/link";
import { example } from "@/lib/explain/topics";
import { LANGUAGE_LIST, LANGUAGES, type Language } from "@/lib/game/languages";
import { english, LONGEST, sentences } from "@/lib/message/text";
import type { Text } from "@/lib/messages";
import { doing, useClear } from "../explain/Clear";
import { PROBLEMS } from "../game/shared";
import { Fill } from "../message/Fill";
import { person, PersonIcon } from "../places";
import { Top } from "../Top";
import { pick, useSettings } from "../useSettings";
import { Bars } from "./Call";
import { Dial } from "./Dial";
import { inTheirs, Ways } from "./Ways";
import "./agent.css";

const AGREED = "borno-khata-mirror-agreed", NAME = "akshara-from", NUMBER = "akshara-from-number"; // the first is the same agreement as everywhere: the same recording, sent to the same place
const read = (key: string) => { try { return localStorage.getItem(key) ?? ""; } catch { return ""; } };
const write = (key: string, value: string) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch {} };
type Who = Ask["listener"];
const WHO: Record<Who, Text> = { patient: "A patient", customer: "A customer", grandmother: "Someone at home" };
const STEPS: readonly (readonly [Text, Text])[] = [["You write it once", "In English or in {language}, typed or spoken."], ["The agent explains it to them", "It asks what they understood, and explains the missing part again."], ["You see what came across", "Their own words come back to you, point by point."]];

type Checked = { text: string; from: "english" | "letters"; doubt: string[] } & { english: string[] };
async function getReady(body: object): Promise<Checked> {
  const res = await fetch("/agent/ready", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => { throw new Error("offline"); }), out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "other");
  return out;
}

/** Where someone hands a message over to the agent. They read and change every line before it goes out: the agent says nothing else. `calls`: a real phone call can be made too. */
export function Give({ calls }: { calls: boolean }) {
  const { language, screens, t, num } = useSettings(), tag = LANGUAGES[language].tag, clear = useClear();
  const [who, setWho] = useState<Who>("patient"), [draft, setDraft] = useState(""), [lines, setLines] = useState<string[] | null>(null), [glosses, setGlosses] = useState<Record<string, string>>({}), [doubt, setDoubt] = useState<string[]>([]), [original, setOriginal] = useState(""), [note, setNote] = useState<Text | null>(null), [left, setLeft] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<Text | null>(null), [agreed, setAgreed] = useState(false), [from, setFrom] = useState(""), [number, setNumber] = useState(""), [invite, setInvite] = useState<{ for: string; text: string } | null>(null);
  const checking = useRef<HTMLElement>(null), made = lines !== null;

  useEffect(() => {
    setAgreed(read(AGREED) === "1"); setFrom(read(NAME)); setNumber(read(NUMBER));
    const it = open(location.hash), to = location.hash.slice(1);
    if (it && "ask" in it) { // what is left over from an answer
      setWho(it.ask.listener); setLines(it.ask.points); setFrom(it.ask.from);
      if (it.ask.language !== language) pick(it.ask.language, screens).catch(() => {});
    } else if (Object.hasOwn(WHO, to)) setWho(to as Who);
    else if (to.startsWith("say=")) { try { setDraft(decodeURIComponent(to.slice(4)).slice(0, LONGEST)); } catch {} history.replaceState(null, "", location.pathname); } // a message shared from another app
    return hush;
  }, []);
  useEffect(() => { if (made) checking.current?.scrollIntoView({ block: "start" }); }, [made]);
  const name = flat(from).slice(0, LONGEST_NAME);
  useEffect(() => { let live = true; if (name) inTheirs(language, "{from} has a short message for you. A voice tells you in your language and asks what you understood. Tap to answer:", { from: name }).then((text) => { if (live) setInvite({ for: name, text }); }); return () => { live = false; }; }, [name, language]);

  function choose(l: Language) { if (l === language) return; setLines(null); setNote(null); pick(l, screens).catch(() => setProblem(PROBLEMS.offline)); }
  /** What the lines say in English, for a sender who does not read the language, and what they may not say as the sender did. Without it the lines still stand. */
  async function look(lines: string[], original: string) {
    const got = await getReady({ language, lines, original }).catch(() => null);
    if (got) setGlosses((had) => ({ ...had, ...Object.fromEntries(lines.map((x, i) => [x, got.english[i]])) }));
    return got;
  }
  /**
   * English is put into their language, then the agent looks for easier words and checks its own work. A policy keeps its words. When it fails, the sender's own sentences are used. In the end the lines
   * are held against the English once more, because two small changes can add up; when the easier words lost something, the plain translation is taken.
   */
  async function prepare() {
    setProblem(null); setNote(null); setGlosses({}); setDoubt([]); setOriginal(""); setLeft([]); setBusy(true);
    try {
      let text = draft.trim(), said: Text | null = null, plain: Checked | null = null;
      if (english(text)) { plain = await getReady({ language, text }); text = plain.text; if (plain.from === "english") said = "Translated by AI. Read every line before you send it."; else plain = null; }
      if (tooMany(toPoints(text))) { setProblem("That is too much for one call. Use eight sentences at most."); return setBusy(false); }
      if (!wordsFor(who)) said ??= "These are your own sentences. The agent does not reword a policy.";
      else if (takes(text, LANGUAGES[language].letters)) {
        const done = await clear.start(text, who);
        if (done?.text && !tooMany(toPoints(done.text))) { text = done.text; setLeft(done.hard); said = "The agent put it in easier words and checked that it still says the same. Read every line before you send it."; }
        else said ??= "The agent found no simpler way to say this that is just as exact, so these are your own sentences.";
      }
      let lines = toPoints(text);
      if (plain || screens === "en") {
        const from = plain ? draft.trim() : "", got = await look(lines, from), lost = got?.doubt ?? (plain ? sentences(from) : []); // what could not be checked is in doubt too
        setOriginal(from); setDoubt(lost);
        if (plain && plain.text !== text && lost.length > plain.doubt.length) { lines = toPoints(plain.text); setDoubt(plain.doubt); setLeft([]); said = "Translated by AI. Read every line before you send it."; await look(lines, ""); }
        else if (lost.length) said = "Translated by AI. Read every line before you send it."; // never "it still says the same" beside a doubt
      }
      setLines(lines); setNote(said);
    } catch (e) { setProblem(PROBLEMS[(e as Error).message] ?? PROBLEMS.other); }
    setBusy(false);
  }
  const change = (i: number, text: string) => setLines((all) => all!.map((x, k) => (k === i ? text : x)));
  const points = (lines ?? []).map(flat).filter(Boolean), typed = number.trim(), back = typed ? phone(typed) : null, ask: Ask = { language, listener: who, from: name, back, points };
  const ready = canAsk(ask) && (!typed || !!back), sample = example(language, who)?.formal, subject = invite?.text.split(/[.।]/)[0] ?? "";

  return <main className={`scene on-explain on-give hue-${person(who).hue}`}><Top at="agent" />
    <section className="give">
      <div className="give-say"><h1>{t("Let the agent explain it")}</h1>
        <p className="lead">{t("Tell it once. The agent talks to your patient, your customer or your family, and keeps explaining until they can say it back.")}</p>
        <ol className="give-steps">{STEPS.map(([title, about], i) => <li key={title}><b aria-hidden="true">{num(i + 1)}</b><span><strong>{t(title)}</strong>{t(about)}</span></li>)}</ol></div>

      {!lines ? <div className="pane give-form" aria-busy={busy}>
        <fieldset className="give-who"><legend>{t("Who should understand it?")}</legend>{(Object.keys(WHO) as Who[]).map((x) => <button key={x} className={`hue-${person(x).hue}`} aria-pressed={who === x} disabled={busy} onClick={() => setWho(x)}><PersonIcon of={x} /><span>{t(WHO[x])}</span></button>)}</fieldset>
        <label className="give-in">{t("Which language do they speak?")}<select value={language} disabled={busy} onChange={(e) => choose(e.target.value as Language)}>{LANGUAGE_LIST.map((l) => <option key={l} value={l} lang={LANGUAGES[l].tag}>{LANGUAGES[l].name}{screens === l ? "" : ` · ${LANGUAGES[l].en}`}</option>)}</select></label>
        <label className="field">{t("What should they know?")}<textarea lang={english(draft) ? "en" : tag} rows={5} maxLength={LONGEST} disabled={busy} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("Write it in English or in {language}")} /></label>
        {busy ? <div className="give-work" aria-live="polite"><Bars /><p>{clear.busy ? doing(clear.steps?.at(-1), { t, num }) : t("Putting it in {language}…")}</p><p className="small">{t("This can take half a minute.")}</p></div> : <>
          {sample && !draft.trim() && <button className="text" onClick={() => setDraft(sample)}>{t("Fill in an example")}</button>}
          <Fill text="" agreed={agreed} onAgree={() => { setAgreed(true); write(AGREED, "1"); }} onText={(text) => setDraft((had) => (had.trim() ? `${had.trim()}\n${text}` : text).slice(0, LONGEST))} />
          <p className="small">{t("The text goes to Sarvam AI. This app does not keep it. Leave out names and anything private.")}</p>
          {(problem || clear.problem) && <p className="problem" role="alert">{t(problem ?? PROBLEMS[clear.problem])}</p>}
          <button className="main" disabled={!words(draft)} onClick={prepare}>{t("Get it ready")}</button></>}</div>

      : <section className="pane give-form" ref={checking}>
        <div className="give-head"><h2>{t("This is what the agent will say")}</h2><button className="text" onClick={() => { setLines(null); setProblem(null); }}>{t("Start over")}</button></div>
        {note && <p>{t(note)}</p>}
        <ol className="give-lines">{lines.map((x, i) => <li key={i}><b aria-hidden="true">{num(i + 1)}</b><textarea lang={tag} rows={2} maxLength={300} value={x} onChange={(e) => change(i, e.target.value)} onBlur={() => { const now = lines.map(flat); if ((original || screens === "en") && now[i] && !glosses[now[i]]) look(now.filter(Boolean), original).then((got) => { if (got && original) setDoubt(got.doubt); }); }} aria-label={t("Point {n}", { n: num(i + 1) })} />
          {lines.length > 1 && <button className="burger" onClick={() => setLines(lines.filter((_, k) => k !== i))} aria-label={t("Remove point {n}", { n: num(i + 1) })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
          {glosses[flat(x)] && <small lang="en">{glosses[flat(x)]}</small>}</li>)}</ol>
        {doubt.length > 0 && <div className="give-doubt" role="status"><b>{t("These may not have come across exactly. Compare them with the English under each line:")}</b><ul lang="en">{doubt.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        {lines.length < MOST_POINTS && <button className="text" onClick={() => setLines([...lines, ""])}>{t("Add a point")}</button>}
        {left.length > 0 && <p>{t("These words may still be hard:")} <b lang={tag}>{left.join(", ")}</b></p>}
        <div className="give-you"><label className="field">{t("Your name, as they know you")}<input value={from} maxLength={LONGEST_NAME} autoComplete="name" onChange={(e) => { setFrom(e.target.value); write(NAME, flat(e.target.value)); }} /></label>
          <label className="field">{t("Your WhatsApp number (if you like)")}<input value={number} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} onChange={(e) => { setNumber(e.target.value); write(NUMBER, e.target.value.trim()); }} /></label></div>
        <p className="small">{t("With your number, their answer opens in your own chat. Name and number stay in this browser and in the link you send.")}</p>
        {typed && !back && <p className="problem" role="alert">{t("This is not a whole phone number.")}</p>}
        {ready && invite?.for === name ? <><h2>{t("Send it to them")}</h2>
          {calls && <Dial ask={ask} />}
          <Ways text={invite.text} subject={subject} link={askLink(ask)} near t={t} />
          <a className="text link" href={`/listen#${askLink(ask)}`} target="_blank" rel="noreferrer">{t("Hear it first, as they will")}</a>
          <p className="small">{t("The link holds your message, and anyone who has the link can hear it. Leave out names and anything private.")}</p></>
        : !words(from) && <p className="hint">{t("Write your name, and you can send it.")}</p>}</section>}
    </section></main>;
}
