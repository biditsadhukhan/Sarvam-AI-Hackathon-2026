"use client";
import { useEffect, useRef, useState } from "react";
import { shown } from "@/lib/mirror/loans";
import { ABC, findChoices, fits, nfc, phrase } from "@/lib/letters";
import { hush, prepare, say } from "@/lib/audio";
import { APP_NAME } from "@/lib/brand";
import { languageOf, load, save, today, type Page, type Word } from "@/lib/store";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import { DrawPad } from "./DrawPad";
import { HoldToTalk } from "./HoldToTalk";
import { Languages } from "./FirstRun";
import { hasPicture, Picture } from "./Picture";
import { SayAlong } from "./SayAlong";
import { useSettings } from "./useSettings";

type Draft = { words: [string, string]; fromNote?: boolean[]; rhymes: string[]; rhyme: string };
type Lesson = { page: Page; review: boolean };
type Screen = "home" | "tell" | "check" | "learn" | "find" | "done" | "book";

const PROBLEMS: Record<string, Text> = {
  no_mic: "The microphone did not open. Type the note below.",
  hold_again: "The microphone is ready. Now hold the button and speak.",
  too_short: "Keep holding the button until you finish speaking.",
  heard_nothing: "Nothing was heard. Try again, or type it.",
  no_words: "No two words here start with the same letter. Name a few more things: what did they eat or see?",
  busy: "Too many requests. Try again in a while, or use a ready letter.",
  offline: "No connection. You can start with a ready letter.",
  bad_text: "Write the rhyme in {language} letters only, in two short lines.",
  full: "This browser could not keep the page: storage is full or blocked.",
  other: "That did not work. Try again in a moment.",
};

async function post(path: string, body: object) {
  let res: Response;
  try { res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
  catch { throw new Error("offline"); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "other");
  return out;
}

const paper = (letter: string) => `paper-${(letter.codePointAt(0) ?? 0) % 6}`;

export function App({ game }: { /** The languages whose words are ready to play. */ game: Language[] }) {
  const [screen, setScreen] = useState<Screen>("home");
  const { language, t, num, date } = useSettings();
  const abc = ABC[language], tag = LANGUAGES[language].tag;
  const [all, setAll] = useState<Page[]>([]); // the pages of every language
  const pages = all.filter((p) => languageOf(p) === language);
  const [warmed, setWarmed] = useState<Partial<Record<Language, string>>>({});
  const warmedUp = warmed[language];
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [drawings, setDrawings] = useState<Record<string, string | undefined>>({});
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [step, setStep] = useState(0);
  const [cue, setCue] = useState(0); // goes up to hear the same step again
  const [round, setRound] = useState<{ choices: string[]; wrong: string[]; right: boolean }>({ choices: [], wrong: [], right: false });
  const [open, setOpen] = useState<Page | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = load();
    setAll(s.pages); setWarmed(s.warmedUp); setLoaded(true);
  }, []);

  function go(to: Screen) { hush(); setProblem(""); setScreen(to); top.current?.scrollTo(0, 0); window.scrollTo(0, 0); }
  const play = (text: string) => say(text, language).catch((e: Error) => { if (e.name !== "NotAllowedError" && e.name !== "AbortError") setProblem(e.message === "Failed to fetch" ? "offline" : e.message); });
  function keep(next: Page[], warm = warmed) {
    setAll(next); setWarmed(warm);
    if (!save({ pages: next, warmedUp: warm })) setProblem("full");
  }

  const latest = pages.at(-1);
  const needsWarmUp = !!latest && latest.day !== today() && warmedUp !== today();

  function learn(page: Page, review = false) { setLesson({ page, review }); setStep(0); go("learn"); }
  function startToday() { if (needsWarmUp) learn(latest!, true); else go("tell"); }
  function starter(letter: string) {
    const s = abc.starters.find((x) => x.letter === letter)!;
    learn({ id: crypto.randomUUID(), day: today(), language, letter, words: [{ text: s.words[0] }, { text: s.words[1] }], rhyme: s.rhyme });
  }

  async function run(job: () => Promise<void>) {
    setBusy(true); setProblem("");
    try { await job(); } catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }
    setBusy(false);
  }
  const makeDraft = () => run(async () => {
    const out = await post("/api/page", { language, note });
    setDraft({ words: out.words, fromNote: out.fromNote, rhymes: out.rhymes, rhyme: out.rhymes[0] ?? "" });
    setDrawings({});
    go("check");
  });
  const newRhymes = () => run(async () => {
    const words = draft!.words.map((w) => nfc(w.trim())) as [string, string];
    const { rhymes } = await post("/api/page", { language, words });
    if (!rhymes.length) throw new Error("other");
    setDraft({ ...draft!, words, rhymes, rhyme: rhymes[0] });
  });
  const approve = () => run(async () => {
    const words = draft!.words.map((w) => nfc(w.trim()));
    const rhyme = nfc(draft!.rhyme.trim());
    // Fetch the voices now, so that every tap by the child plays at once.
    await prepare([...words.map((w) => phrase(w, language)), ...(rhyme ? [rhyme] : [])], language);
    learn({ id: crypto.randomUUID(), day: today(), language, letter: words[0][0], words: words.map((text): Word => ({ text, drawing: drawings[text] })) as [Word, Word], rhyme });
  });

  function find(count: number) {
    const l = lesson!.page.letter;
    setRound({ choices: findChoices(l, pages.map((p) => p.letter), count, language), wrong: [], right: false });
    go("find"); play(l);
  }
  function saidIt() {
    hush();
    if (step < 2 && !(lesson!.review && step === 0)) setStep(step + 1); else find(2);
  }
  async function choose(l: string) {
    if (round.right || round.wrong.includes(l)) return;
    if (l !== lesson!.page.letter) { setRound({ ...round, wrong: [...round.wrong, l] }); play(lesson!.page.letter); return; }
    setRound({ ...round, right: true });
    play(l);
  }
  function afterRound() {
    if (lesson!.review) { keep(all, { ...warmed, [language]: today() }); setLesson(null); go("tell"); return; }
    if (round.choices.length === 2) return find(3);
    go("done");
    keep([...all, lesson!.page]);
    if (lesson!.page.rhyme) play(lesson!.page.rhyme);
  }

  const say2 = <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem] ?? PROBLEMS.other)}</p>}</div>;
  const back = (to: Screen = "home") => <button className="back" onClick={() => go(to)} aria-label={t("Back")}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></button>;
  const listenIcon = <svg className="ear-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="currentColor" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg>;

  const turn = shown(language);
  const letter = lesson?.page.letter ?? "";
  const color = screen === "learn" || screen === "find" || screen === "done" ? paper(letter)
    : screen === "book" && open ? paper(open.letter) : screen === "check" && draft?.words[0] ? paper(draft.words[0]) : "paper-home";

  const pageView = (p: Page) => (
    <article className="sheet">
      <button className="sheet-letter write" onClick={() => play(p.letter)}>{p.letter}</button>
      <div className="sheet-words">{p.words.map((w) => (
        <button key={w.text} onClick={() => play(phrase(w.text, language))}><Picture word={w.text} drawing={w.drawing} /><span>{w.text}</span></button>))}</div>
      {p.rhyme && <button className="rhyme" onClick={() => play(p.rhyme)}>{p.rhyme}{listenIcon}</button>}
    </article>);

  return (
    <main ref={top} className={`scene at-${screen} ${color}`} aria-busy={busy}>
      {screen === "home" && <>
        <div className="half">
        <header className="home-head">
          <h1>{APP_NAME}</h1>
          <Languages />
        </header>
        <p className="lead">{t("We all speak many languages at once. See whose words are in your {language}.")}</p>
        <a className="start link grid" href="/game">
          <span className="start-turn" lang={tag} aria-hidden="true"><i>{turn.text}</i><span className="start-word">{turn.native.text}</span></span>
          <span><b>{t("Language mirror")}</b><small>{t("Talk for half a minute, and find the older words behind the borrowed ones")}</small></span></a>
        <nav className="ways">
          {loaded && <button className="wide link day" onClick={startToday}>
          {needsWarmUp
            ? <><b>{t("Start today")} · <span lang={tag}>{latest!.letter}</span></b><small>{t("First, last time's letter")}</small></>
            : <><b>{t("Tell today's story")}</b><small>{t("One {language} letter a day, from what your child did today.")}</small></>}
          </button>}
          {game.includes(language) && <a className="wide link" href="/learn"><b>{t("Listen and repeat")}</b><small>{t("Hear words and sentences, and say them back")}</small></a>}
          {game.includes(language) && <a className="wide link" href="/game/play"><b>{t("Word game")}</b><small>{t("See a picture, say its {language} name")}</small></a>}
        </nav>
        </div>
        <div className="half">
        <h2>{t("Ready letters")}</h2>
        <div className="tiles">{abc.starters.map((s) => (
          <button key={s.letter} lang={tag} className={`tile ${paper(s.letter)}`} onClick={() => starter(s.letter)} aria-label={`${s.letter}: ${s.words.join(", ")}`}>
            <span>{s.letter}</span>{s.words.some(hasPicture) ? <Picture word={s.words.find(hasPicture)!} /> : <b>{s.words[0]}</b>}</button>))}</div>
        <button className="wide" onClick={() => { setOpen(null); go("book"); }}>{t("Letter book")}{pages.length > 0 && ` · ${num(pages.length)}`}</button>
        {!abc.reviewed && <p className="small">{t("No {language} speaker has checked these letters and words yet.")}</p>}
        </div>
      </>}

      {screen === "tell" && <>
        <header>{back()}<h1>{t("What did your child do today?")}</h1></header>
        <div className="half">
        <p className="lead">{t("What did they eat, see or play with? Say two or three things in {language}.")}</p>
        <HoldToTalk language={language} label={t("Hold and speak")} holding={t("Listening… let go when done")} busy={t("Writing it down…")}
          onProblem={(c) => setProblem(PROBLEMS[c] ? c : "other")} onText={(x) => { setProblem(""); setNote((n) => (n ? `${n} ${x}` : x).slice(0, 400)); }} />
        </div>
        <div className="half">
        <label className="field">{t("Or type it here")}
          <textarea rows={4} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} placeholder={abc.example} lang={tag} /></label>
        {say2}
        <button className="go" disabled={busy || note.trim().length < 3} onClick={makeDraft}>{busy ? t("Finding a letter…") : t("Find a letter")}</button>
        <p className="small">{t("The microphone is on only while you hold the button, for your own voice. Sarvam AI turns it into text. Please don't record your child here or say their name.")}</p>
        </div>
      </>}

      {screen === "check" && draft && (() => {
        const words = draft.words.map((w) => nfc(w.trim()));
        const first = words[0][0] ?? "";
        const ok = words.map((w) => fits(first, w, language));
        const twins = words[0] === words[1];
        return <>
          <header>{back("tell")}<h1>{t("Check the page")}</h1></header>
          <div className="check-letter" aria-label={t("Letter")}>{first}</div>
          {draft.words.map((w, i) => <div className="check-word" key={i}>
            <label className="field">{t(i ? "Second word" : "First word")}{draft.fromNote && <em>{draft.fromNote[i] ? t("from your note") : t("from the ready words")}</em>}
              <input lang={tag} value={w} maxLength={14} aria-invalid={!ok[i] || twins} onChange={(e) => {
                const next = [...draft.words] as [string, string]; next[i] = e.target.value;
                setDraft({ ...draft, words: next, fromNote: undefined, rhymes: [] });
              }} /></label>
            {hasPicture(words[i]) ? <Picture word={words[i]} /> : ok[i] && <div><p className="small">{t("No picture for this one. Draw it together, or leave it blank.")}</p>
              <DrawPad key={words[i]} word={words[i]} clear={t("Clear")} onDraw={(d) => setDrawings((x) => ({ ...x, [words[i]]: d }))} /></div>}
          </div>)}
          {(ok.includes(false) || twins) && <p className="problem">{t("Use two different words that both start with “{letter}”. A consonant must have no vowel sign or conjunct, as in {examples}.", { letter: first, examples: abc.examples.join(", ") })}</p>}
          <label className="field">{t("Rhyme")}
            <textarea rows={3} maxLength={130} lang={tag} value={draft.rhyme} onChange={(e) => setDraft({ ...draft, rhyme: e.target.value })} /></label>
          <button className="text" disabled={busy || ok.includes(false) || twins} onClick={() => {
            const i = draft.rhymes.indexOf(draft.rhyme);
            if (i + 1 < draft.rhymes.length) setDraft({ ...draft, rhyme: draft.rhymes[i + 1] }); else newRhymes();
          }}>{t("Show another rhyme")}</button>
          {say2}
          <button className="go" disabled={busy || ok.includes(false) || twins} onClick={approve}>{busy ? t("Getting it ready…") : t("Looks good, start")}</button>
        </>;
      })()}

      {screen === "learn" && lesson && (() => {
        const w = step ? lesson.page.words[step - 1] : null;
        const text = w ? phrase(w.text, language) : letter;
        return <>
          <header>{back()}<h1 className="quiet">{lesson.review ? t("Last time's letter") : t("Tap to listen")}</h1></header>
          <button key={step} className="card" onClick={() => setCue(cue + 1)} aria-label={text}>
            {w ? <><Picture word={w.text} drawing={w.drawing} /><span className="card-word write"><b>{w.text[0]}</b>{w.text.slice(1)}</span></> : <span className="big write">{letter}</span>}
            {listenIcon}
          </button>
          <div className="half">
          <p className="center">{t("Parent: ask your child to say “{text}”", { text })}</p>
          <SayAlong item={{ id: `${lesson.page.id} ${step}`, kind: w ? "word" : "letter", text, forms: [w ? w.text : letter] }} language={language} t={t} cue={cue} onAgain={() => setCue(cue + 1)} onNext={saidIt} />
          </div>
        </>;
      })()}

      {screen === "find" && <>
        <header>{back()}<h1 className="quiet">{t("Which letter?")}</h1></header>
        <button className="hear" onClick={() => play(letter)} aria-label={t("Hear it again")}>{listenIcon}</button>
        <div className={`choices n${round.choices.length}`}>{round.choices.map((l) => (
          <button key={l} disabled={round.wrong.includes(l) || (round.right && l !== letter)} className={round.right && l === letter ? "right" : ""} onClick={() => choose(l)}>{l}</button>))}</div>
        {say2}
        <div className="after" aria-live="polite">{round.right ? <button className="go" onClick={afterRound}>{t("Well done! Next")}</button>
          : round.wrong.length > 0 && <p className="lead">{t("Let's listen once more.")}</p>}</div>
      </>}

      {screen === "done" && lesson && <>
        <header><h1>{t("Today's page is ready")}</h1></header>
        {pageView(lesson.page)}
        {say2}
        <button className="go" onClick={() => { setOpen(null); go("book"); }}>{t("See it in the book")}</button>
        <button className="text" onClick={() => go("home")}>{t("Back to start")}</button>
      </>}

      {screen === "book" && !open && <>
        <header>{back()}<h1>{t("Letter book")}</h1></header>
        {pages.length === 0 ? <p className="lead">{t("No pages yet. Finish a letter and it will be kept here.")}</p>
          : <div className="tiles">{[...pages].reverse().map((p) => (
            <button key={p.id} className={`tile ${paper(p.letter)}`} onClick={() => { go("book"); setOpen(p); }} aria-label={`${p.letter}: ${p.words.map((w) => w.text).join(", ")}`}>
              <span>{p.letter}</span><Picture word={p.words[0].text} drawing={p.words[0].drawing} />
              <small>{date(new Date(`${p.day}T12:00`))}</small></button>))}</div>}
        <p className="small">{t("The book is kept only in this browser on this phone.")}</p>
      </>}

      {screen === "book" && open && <>
        <header><button className="back" onClick={() => { go("book"); setOpen(null); }} aria-label={t("Back")}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></button><h1 className="quiet">{t("Tap to listen")}</h1></header>
        {pageView(open)}
        {say2}
        <button className="text" onClick={() => { if (confirm(t("Delete this page? This can't be undone."))) { keep(all.filter((p) => p.id !== open.id)); setOpen(null); } }}>{t("Delete this page")}</button>
      </>}
    </main>
  );
}
