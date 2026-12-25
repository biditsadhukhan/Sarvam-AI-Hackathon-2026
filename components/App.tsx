"use client";
import { useEffect, useRef, useState } from "react";
import { fits, findChoices, nfc, phrase, STARTERS } from "@/lib/bengali";
import { hush, prepare, say } from "@/lib/audio";
import { load, save, today, type Page, type Word } from "@/lib/store";
import { LANGUAGES } from "@/lib/game/languages";
import { M, Strokes } from "./Strokes";
import { DrawPad } from "./DrawPad";
import { HoldToTalk } from "./HoldToTalk";
import { AppLanguage, LearnLanguage } from "./Pickers";
import { hasPicture, Picture } from "./Picture";
import { SayAlong } from "./SayAlong";
import { useSettings } from "./useSettings";

type Draft = { words: [string, string]; fromNote?: boolean[]; rhymes: string[]; rhyme: string };
type Lesson = { page: Page; review: boolean };
type Screen = "home" | "tell" | "check" | "learn" | "find" | "done" | "book";

const PROBLEMS: Record<string, [string, string]> = {
  no_mic: ["মাইক খোলা গেল না। নিচে লিখে দিন।", "The microphone did not open. Type the note below."],
  hold_again: ["মাইক তৈরি। এবার চেপে ধরে বলুন।", "The microphone is ready. Now hold the button and speak."],
  too_short: ["কথা বলা শেষ হওয়া পর্যন্ত বোতামটা চেপে ধরে রাখুন।", "Keep holding the button until you finish speaking."],
  heard_nothing: ["কিছু শোনা যায়নি। আবার বলুন বা লিখে দিন।", "Nothing was heard. Try again, or type it."],
  no_words: ["এই কথা থেকে এক অক্ষরের দুটো শব্দ পাওয়া গেল না। আরও দু-একটা জিনিসের নাম বলুন: কী খেল, কী দেখল?", "No two words here start with the same letter. Name a few more things: what did they eat or see?"],
  busy: ["একটু বেশি বার চাওয়া হয়েছে। কিছুক্ষণ পরে চেষ্টা করুন, বা নিচের তৈরি অক্ষর নিন।", "Too many requests. Try again in a while, or use a ready letter."],
  offline: ["ইন্টারনেট পাওয়া যাচ্ছে না। তৈরি অক্ষর দিয়ে শুরু করতে পারেন।", "No connection. You can start with a ready letter."],
  bad_text: ["ছড়াটা শুধু বাংলা অক্ষরে, দুটো ছোট লাইনে লিখুন।", "Write the rhyme in Bengali letters only, in two short lines."],
  full: ["ব্রাউজারে জায়গা নেই, তাই পাতাটা রাখা গেল না।", "This browser could not keep the page: storage is full or blocked."],
  other: ["এখন হল না। একটু পরে আবার চেষ্টা করুন।", "That did not work. Try again in a moment."],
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

export function App({ game }: { game: boolean }) {
  const [screen, setScreen] = useState<Screen>("home");
  const { ready, english, language, t, num, switchApp, learnLanguage } = useSettings();
  const [pages, setPages] = useState<Page[]>([]);
  const [warmedUp, setWarmedUp] = useState<string>();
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
    setPages(s.pages); setWarmedUp(s.warmedUp); setLoaded(true);
  }, []);

  function go(to: Screen) { hush(); setProblem(""); setScreen(to); top.current?.scrollTo(0, 0); window.scrollTo(0, 0); }
  const play = (text: string) => say(text).catch((e: Error) => { if (e.name !== "NotAllowedError" && e.name !== "AbortError") setProblem(e.message === "Failed to fetch" ? "offline" : e.message); });
  function keep(next: Page[], warm = warmedUp) {
    setPages(next); setWarmedUp(warm);
    if (!save({ pages: next, warmedUp: warm })) setProblem("full");
  }

  const latest = pages.at(-1);
  const needsWarmUp = !!latest && latest.day !== today() && warmedUp !== today();

  function learn(page: Page, review = false) { setLesson({ page, review }); setStep(0); go("learn"); }
  function startToday() { if (needsWarmUp) learn(latest!, true); else go("tell"); }
  function starter(letter: string) {
    const s = STARTERS.find((x) => x.letter === letter)!;
    learn({ id: crypto.randomUUID(), day: today(), letter, words: [{ text: s.words[0] }, { text: s.words[1] }], rhyme: s.rhyme });
  }

  async function run(job: () => Promise<void>) {
    setBusy(true); setProblem("");
    try { await job(); } catch (e) { const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "other"); }
    setBusy(false);
  }
  const makeDraft = () => run(async () => {
    const out = await post("/api/page", { note });
    setDraft({ words: out.words, fromNote: out.fromNote, rhymes: out.rhymes, rhyme: out.rhymes[0] ?? "" });
    setDrawings({});
    go("check");
  });
  const newRhymes = () => run(async () => {
    const words = draft!.words.map((w) => nfc(w.trim())) as [string, string];
    const { rhymes } = await post("/api/page", { words });
    if (!rhymes.length) throw new Error("other");
    setDraft({ ...draft!, words, rhymes, rhyme: rhymes[0] });
  });
  const approve = () => run(async () => {
    const words = draft!.words.map((w) => nfc(w.trim()));
    const rhyme = nfc(draft!.rhyme.trim());
    // Fetch the voices now, so that every tap by the child plays at once.
    await prepare([...words.map(phrase), ...(rhyme ? [rhyme] : [])]);
    learn({ id: crypto.randomUUID(), day: today(), letter: words[0][0], words: words.map((text): Word => ({ text, drawing: drawings[text] })) as [Word, Word], rhyme });
  });

  function find(count: number) {
    const l = lesson!.page.letter;
    setRound({ choices: findChoices(l, pages.map((p) => p.letter), count), wrong: [], right: false });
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
    if (lesson!.review) { keep(pages, today()); setLesson(null); go("tell"); return; }
    if (round.choices.length === 2) return find(3);
    go("done");
    keep([...pages, lesson!.page]);
    if (lesson!.page.rhyme) play(lesson!.page.rhyme);
  }

  const say2 = <div role="alert">{problem && <p className="problem">{t(...(PROBLEMS[problem] ?? PROBLEMS.other))}</p>}</div>;
  const back = (to: Screen = "home") => <button className="back" onClick={() => go(to)} aria-label={t("ফিরে যান", "Back")}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></button>;
  const listenIcon = <svg className="ear-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="currentColor" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg>;

  const letter = lesson?.page.letter ?? "";
  const color = screen === "learn" || screen === "find" || screen === "done" ? paper(letter)
    : screen === "book" && open ? paper(open.letter) : screen === "check" && draft?.words[0] ? paper(draft.words[0]) : "paper-home";

  const pageView = (p: Page) => (
    <article className="sheet">
      <button className="sheet-letter write" onClick={() => play(p.letter)}>{p.letter}</button>
      <div className="sheet-words">{p.words.map((w) => (
        <button key={w.text} onClick={() => play(phrase(w.text))}><Picture word={w.text} drawing={w.drawing} /><span>{w.text}</span></button>))}</div>
      {p.rhyme && <button className="rhyme" onClick={() => play(p.rhyme)}>{p.rhyme}{listenIcon}</button>}
    </article>);

  return (
    <main ref={top} className={`scene at-${screen} ${color}`} aria-busy={busy}>
      {screen === "home" && <>
        <div className="half">
        <header className="home-head">
          <h1>{t("বর্ণখাতা", "Borno Khata")}</h1>
          <AppLanguage english={english} onSwitch={switchApp} />
        </header>
        <a className="to-mirror" href="/game">
          <svg viewBox="0 0 48 48" aria-hidden="true"><Strokes of={[["M24 5v38", M.white], ["M18 13L5 24l13 11z", M.blue, .4], ["M30 13l13 11-13 11z", M.gold, .4]]} /></svg>
          <span><b>{t("ভাষার আয়না", "Language mirror")}</b><small>{t("কথা বলুন, দেখুন কতটা বাংলা", "Talk, and see how much of it is Bengali")}</small></span></a>
        <p className="lead">{language === "bn" ? t("আজ যা যা হল, তার থেকেই একটা অক্ষর।", "One Bengali letter a day, from what your child did today.")
          : t(`শুনে আর বলে ${LANGUAGES[language].bn} শিখুন।`, `Learn ${LANGUAGES[language].en} by listening and speaking.`)}</p>
        {ready && <LearnLanguage t={t} language={language} onPick={learnLanguage} />}
        {loaded && ready && (language === "bn" ? <button className="start grid" onClick={startToday}>
          {needsWarmUp
            ? <><span className="start-letter write">{latest!.letter}</span><span><b>{t("আজ শুরু করি", "Start today")}</b><small>{t("আগে গতবারের অক্ষর", "First, last time's letter")}</small></span></>
            : <><Picture word="গল্প" /><span><b>{t("আজকের গল্প বলুন", "Tell today's story")}</b><small>{t("বাবা-মা বলবেন, খুদে শিখবে", "You tell it, your child learns from it")}</small></span></>}
        </button> : game ? <a key={language} className="start grid link" href="/learn">
          <span className="start-word write" lang={language}>{LANGUAGES[language].sample.text}</span><span><b>{t("শুনি আর বলি", "Listen and repeat")}</b><small>{t("শব্দ আর বাক্য", "Words and sentences")}</small></span></a>
          : <p className="problem">{t("এই ভাষার শব্দগুলো এখনও যাচাই হচ্ছে।", "The words in this language are still being checked.")}</p>)}
        </div>
        <div className="half">
        {language === "bn" ? <>
        <h2>{t("তৈরি অক্ষর", "Ready letters")}</h2>
        <div className="tiles">{STARTERS.map((s) => (
          <button key={s.letter} className={`tile ${paper(s.letter)}`} onClick={() => starter(s.letter)} aria-label={`${s.letter}: ${s.words.join(", ")}`}>
            <span>{s.letter}</span><Picture word={s.words[0]} /></button>))}</div>
        <button className="wide" onClick={() => { setOpen(null); go("book"); }}>{t("অক্ষরের খাতা", "Letter book")}{pages.length > 0 && ` · ${num(pages.length)}`}</button>
        {game && <a className="wide link" href="/learn">{t("শুনি আর বলি", "Listen and repeat")}</a>}
        </> : <p className="small">{t("অক্ষরের পাঠ আপাতত শুধু বাংলায়।", "Letter lessons are only in Bengali for now.")}</p>}
        {game && <a className="wide link" href="/game/play">{t("শব্দের খেলা", "Word game")}</a>}
        </div>
      </>}

      {screen === "tell" && <>
        <header>{back()}<h1>{t("আজ ও কী কী করল?", "What did your child do today?")}</h1></header>
        <div className="half">
        <p className="lead">{t("কী খেল, কী দেখল, কী নিয়ে খেলল? দু-তিনটে কথা বাংলায় বলুন।", "What did they eat, see or play with? Say two or three things in Bengali.")}</p>
        <HoldToTalk label={t("চেপে ধরে বলুন", "Hold and speak")} holding={t("শুনছি… শেষ হলে ছেড়ে দিন", "Listening… let go when done")} busy={t("লিখছি…", "Writing it down…")}
          onProblem={(c) => setProblem(PROBLEMS[c] ? c : "other")} onText={(x) => { setProblem(""); setNote((n) => (n ? `${n} ${x}` : x).slice(0, 400)); }} />
        </div>
        <div className="half">
        <label className="field">{t("বা এখানে লিখুন", "Or type it here")}
          <textarea rows={4} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} placeholder="আজ পার্কে বল খেলেছে, একটা বক দেখেছে…" lang="bn" /></label>
        {say2}
        <button className="go" disabled={busy || note.trim().length < 3} onClick={makeDraft}>{busy ? t("অক্ষর খুঁজছি…", "Finding a letter…") : t("অক্ষর খুঁজুন", "Find a letter")}</button>
        <p className="small">{t("মাইক শুধু বোতাম চেপে ধরলে চলে, আপনার কথা লেখার জন্য। কথাটা লেখা হয় Sarvam AI দিয়ে। এখানে শিশুর গলা রেকর্ড করবেন না, নাম বলারও দরকার নেই।", "The microphone is on only while you hold the button, for your own voice. Sarvam AI turns it into text. Please don't record your child here or say their name.")}</p>
        </div>
      </>}

      {screen === "check" && draft && (() => {
        const words = draft.words.map((w) => nfc(w.trim()));
        const first = words[0][0] ?? "";
        const ok = words.map((w) => fits(first, w));
        const twins = words[0] === words[1];
        return <>
          <header>{back("tell")}<h1>{t("পাতাটা দেখে নিন", "Check the page")}</h1></header>
          <div className="check-letter" aria-label={t("অক্ষর", "Letter")}>{first}</div>
          {draft.words.map((w, i) => <div className="check-word" key={i}>
            <label className="field">{t(i ? "দ্বিতীয় শব্দ" : "প্রথম শব্দ", i ? "Second word" : "First word")}{draft.fromNote && <em>{draft.fromNote[i] ? t("আপনার কথা থেকে", "from your note") : t("তৈরি শব্দ থেকে", "from the ready words")}</em>}
              <input lang="bn" value={w} maxLength={14} aria-invalid={!ok[i] || twins} onChange={(e) => {
                const next = [...draft.words] as [string, string]; next[i] = e.target.value;
                setDraft({ ...draft, words: next, fromNote: undefined, rhymes: [] });
              }} /></label>
            {hasPicture(words[i]) ? <Picture word={words[i]} /> : ok[i] && <div><p className="small">{t("এর ছবি নেই। দুজনে মিলে এঁকে দিন, বা ফাঁকা রাখুন।", "No picture for this one. Draw it together, or leave it blank.")}</p>
              <DrawPad key={words[i]} word={words[i]} clear={t("মুছে আবার আঁকুন", "Clear")} onDraw={(d) => setDrawings((x) => ({ ...x, [words[i]]: d }))} /></div>}
          </div>)}
          {(ok.includes(false) || twins) && <p className="problem">{t(`দুটো আলাদা শব্দ দিন, দুটোই “${first}” দিয়ে শুরু। ব্যঞ্জনবর্ণ হলে প্রথম অক্ষরে কার-চিহ্ন বা যুক্তাক্ষর চলবে না, যেমন কলা, কলম।`, `Use two different words that both start with “${first}”. A consonant must have no vowel sign or conjunct, as in কলা and কলম.`)}</p>}
          <label className="field">{t("ছড়া", "Rhyme")}
            <textarea rows={3} maxLength={130} lang="bn" value={draft.rhyme} onChange={(e) => setDraft({ ...draft, rhyme: e.target.value })} /></label>
          <button className="text" disabled={busy || ok.includes(false) || twins} onClick={() => {
            const i = draft.rhymes.indexOf(draft.rhyme);
            if (i + 1 < draft.rhymes.length) setDraft({ ...draft, rhyme: draft.rhymes[i + 1] }); else newRhymes();
          }}>{t("অন্য ছড়া দেখান", "Show another rhyme")}</button>
          {say2}
          <button className="go" disabled={busy || ok.includes(false) || twins} onClick={approve}>{busy ? t("তৈরি হচ্ছে…", "Getting it ready…") : t("ঠিক আছে, শুরু করি", "Looks good, start")}</button>
        </>;
      })()}

      {screen === "learn" && lesson && (() => {
        const w = step ? lesson.page.words[step - 1] : null;
        const text = w ? phrase(w.text) : letter;
        return <>
          <header>{back()}<h1 className="quiet">{lesson.review ? t("গতবারের অক্ষর", "Last time's letter") : t("ছুঁয়ে শুনি", "Tap to listen")}</h1></header>
          <button key={step} className="card" onClick={() => setCue(cue + 1)} aria-label={text}>
            {w ? <><Picture word={w.text} drawing={w.drawing} /><span className="card-word write"><b>{w.text[0]}</b>{w.text.slice(1)}</span></> : <span className="big write">{letter}</span>}
            {listenIcon}
          </button>
          <div className="half">
          <p className="center">{t(`বাবা-মা: “${text}” বলতে বলুন`, `Parent: ask your child to say “${text}”`)}</p>
          <SayAlong item={{ id: `${lesson.page.id} ${step}`, kind: w ? "word" : "letter", text, forms: [w ? w.text : letter] }} language="bn" t={t} cue={cue} onAgain={() => setCue(cue + 1)} onNext={saidIt} />
          </div>
        </>;
      })()}

      {screen === "find" && <>
        <header>{back()}<h1 className="quiet">{t("কোন অক্ষর?", "Which letter?")}</h1></header>
        <button className="hear" onClick={() => play(letter)} aria-label={t("আবার শুনি", "Hear it again")}>{listenIcon}</button>
        <div className={`choices n${round.choices.length}`}>{round.choices.map((l) => (
          <button key={l} disabled={round.wrong.includes(l) || (round.right && l !== letter)} className={round.right && l === letter ? "right" : ""} onClick={() => choose(l)}>{l}</button>))}</div>
        {say2}
        <div className="after" aria-live="polite">{round.right ? <button className="go" onClick={afterRound}>{t("বাহ্‌! এগিয়ে যাই", "Well done! Next")}</button>
          : round.wrong.length > 0 && <p className="lead">{t("আরেকবার শুনে দেখি।", "Let's listen once more.")}</p>}</div>
      </>}

      {screen === "done" && lesson && <>
        <header><h1>{t("আজকের পাতা তৈরি", "Today's page is ready")}</h1></header>
        {pageView(lesson.page)}
        {say2}
        <button className="go" onClick={() => { setOpen(null); go("book"); }}>{t("খাতায় দেখি", "See it in the book")}</button>
        <button className="text" onClick={() => go("home")}>{t("শুরুতে ফিরি", "Back to start")}</button>
      </>}

      {screen === "book" && !open && <>
        <header>{back()}<h1>{t("অক্ষরের খাতা", "Letter book")}</h1></header>
        {pages.length === 0 ? <p className="lead">{t("এখনও কোনো পাতা নেই। একটা অক্ষর শেষ করলে এখানে থাকবে।", "No pages yet. Finish a letter and it will be kept here.")}</p>
          : <div className="tiles">{[...pages].reverse().map((p) => (
            <button key={p.id} className={`tile ${paper(p.letter)}`} onClick={() => { go("book"); setOpen(p); }} aria-label={`${p.letter}: ${p.words.map((w) => w.text).join(", ")}`}>
              <span>{p.letter}</span><Picture word={p.words[0].text} drawing={p.words[0].drawing} />
              <small>{new Date(`${p.day}T12:00`).toLocaleDateString(english ? "en-IN" : "bn-IN", { day: "numeric", month: "short" })}</small></button>))}</div>}
        <p className="small">{t("খাতাটা শুধু এই ফোনের এই ব্রাউজারে থাকে।", "The book is kept only in this browser on this phone.")}</p>
      </>}

      {screen === "book" && open && <>
        <header><button className="back" onClick={() => { go("book"); setOpen(null); }} aria-label={t("ফিরে যান", "Back")}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></button><h1 className="quiet">{t("ছুঁয়ে শুনি", "Tap to listen")}</h1></header>
        {pageView(open)}
        {say2}
        <button className="text" onClick={() => { if (confirm(t("পাতাটা মুছে ফেলবেন? আর ফেরানো যাবে না।", "Delete this page? This can't be undone."))) { keep(pages.filter((p) => p.id !== open.id)); setOpen(null); } }}>{t("পাতাটা মুছুন", "Delete this page")}</button>
      </>}
    </main>
  );
}
