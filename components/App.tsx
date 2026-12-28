"use client";
import { useEffect, useRef, useState } from "react";
import { ABC, findChoices, fits, GROUPS, mark, nameOf, nfc, phrase, type Row } from "@/lib/letters";
import { hush, line, prepare, say } from "@/lib/audio";
import { ready, type Story as Tale } from "@/lib/story/ready";
import { clean, MOST, type Part } from "@/lib/story/parts";
import { languageOf, load, save, today, type Page, type Word } from "@/lib/store";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import type { Text } from "@/lib/messages";
import { DrawPad } from "./DrawPad";
import { HoldToTalk } from "./HoldToTalk";
import { hasPicture, Picture } from "./Picture";
import { Tick } from "./places";
import { SayAlong } from "./SayAlong";
import { Story } from "./story/Story";
import { Top } from "./Top";
import { useSettings } from "./useSettings";

type Draft = { words: [string, string]; fromNote?: boolean[]; rhymes: string[]; rhyme: string };
/** The story of the page being checked: the lines as written, which know how they are said, and the text the parent sees. */
type Writing = { parts: Part[]; text: string; busy: boolean };
type Lesson = { page: Page; review: boolean };
type Screen = "home" | "tell" | "check" | "learn" | "find" | "done" | "book" | "stories" | "story";

const PROBLEMS: Record<string, Text> = {
  no_mic: "The microphone did not open. Type the note below.",
  hold_again: "The microphone is ready. Now hold the button and speak.",
  too_short: "Keep holding the button until you finish speaking.",
  heard_nothing: "Nothing was heard. Try again, or type it.",
  no_words: "No two words here start with the same letter. Name a few more things: what did they eat or see?",
  busy: "Too many requests. Try again in a while, or pick a letter from the list.",
  offline: "No connection. You can pick a letter from the list.",
  bad_text: "Write the rhyme in {language} letters only, in two short lines.",
  no_story: "No story came this time. Try again, or go on without one.",
  bad_story: "Write the story in {language} letters only, in at most 7 short lines.",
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

const HEADS: Record<(typeof GROUPS)[number], Text> = { vowels: "Vowels", consonants: "Consonants", more: "More letters" };
const paper = (letter: string) => `paper-${(letter.codePointAt(0) ?? 0) % 6}`;

/** The letters, or with `stories` the stories: two pages that share the pages a family has made. */
export function App({ stories }: { stories?: true }) {
  const first: Screen = stories ? "stories" : "home", [screen, setScreen] = useState<Screen>(first);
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
  const [writing, setWriting] = useState<Writing>({ parts: [], text: "", busy: false }), wanted = useRef(0);
  const [tale, setTale] = useState<{ story: Tale; drawings?: Record<string, string | undefined>; back: Screen } | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!stories && new URLSearchParams(location.search).has("stories")) return location.replace("/stories"); // where the stories used to be
    const s = load();
    setAll(s.pages); setWarmed(s.warmedUp); setLoaded(true);
  }, []);

  function go(to: Screen) { hush(); setProblem(""); setScreen(to === "home" ? first : to); top.current?.scrollTo(0, 0); window.scrollTo(0, 0); }
  const play = (text: string) => say(text, language).catch((e: Error) => { if (e.name !== "NotAllowedError" && e.name !== "AbortError") setProblem(e.message === "Failed to fetch" ? "offline" : e.message); });
  function keep(next: Page[], warm = warmed) {
    setAll(next); setWarmed(warm);
    if (!save({ pages: next, warmedUp: warm })) setProblem("full");
  }

  const met = new Set(pages.map((p) => p.letter)); // the letters the child has a page of
  const latest = pages.at(-1);
  const needsWarmUp = !!latest && latest.day !== today() && warmedUp !== today();

  function learn(page: Page, review = false) { setLesson({ page, review }); setStep(0); go("learn"); }
  function startToday() { if (needsWarmUp) learn(latest!, true); else go("tell"); }
  const begin = ({ letter, words }: Row) => learn({ id: crypto.randomUUID(), day: today(), language, letter, words: words.map((text) => ({ text })), rhyme: abc.starters.find((s) => s.letter === letter)?.rhyme ?? "" });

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
    writeStory(out.words);
  });
  const newRhymes = () => run(async () => {
    const words = draft!.words.map((w) => nfc(w.trim())) as [string, string];
    const { rhymes } = await post("/api/page", { language, words });
    if (!rhymes.length) throw new Error("other");
    setDraft({ ...draft!, words, rhymes, rhyme: rhymes[0] });
  });
  /** Written while the parent looks at the page. The newest wish counts, so a story for words that were changed is dropped. */
  async function writeStory(words: string[]) {
    const mine = ++wanted.current;
    setWriting({ parts: [], text: "", busy: true });
    try {
      const { parts } = await post("/story/write", { language, note, words: words.map((w) => nfc(w.trim())) }) as { parts: Part[] };
      if (mine === wanted.current) setWriting({ parts, text: parts.map((p) => p.text).join("\n"), busy: false });
    } catch (e) { if (mine === wanted.current) { setWriting({ parts: [], text: "", busy: false }); const m = (e as Error).message; setProblem(PROBLEMS[m] ? m : "no_story"); } }
  }
  /** The lines the parent agreed to. A line keeps its feeling when only its words were changed. */
  function agreed(): Part[] {
    const lines = writing.text.split("\n").map((l) => l.trim()).filter(Boolean), parts = lines.map((text, i) => clean({ ...writing.parts[i], text }, language));
    if (lines.length > MOST || parts.includes(null)) throw new Error("bad_story");
    return parts as Part[];
  }
  /** The story of a page: the family's own, or the ready one with the same two words. */
  const storyOf = (p: Page): Tale | undefined => p.story?.length ? { letter: p.letter, words: p.words.map((w) => w.text), parts: p.story } : p.words.length < 2 ? undefined : ready(language).find((s) => p.words.every((w) => s.words.includes(w.text)));
  function tellStory(story: Tale, back: Screen, page?: Page) { setTale({ story, back, drawings: page && Object.fromEntries(page.words.map((w) => [w.text, w.drawing])) }); go("story"); }
  const approve = () => run(async () => {
    const words = draft!.words.map((w) => nfc(w.trim()));
    const rhyme = nfc(draft!.rhyme.trim()), story = agreed();
    wanted.current++;
    // Fetch the voices now, so that every tap by the child plays at once.
    await prepare([...words.map((w) => phrase(w, language)), ...(rhyme ? [rhyme] : [])], language);
    learn({ id: crypto.randomUUID(), day: today(), language, letter: words[0][0], words: words.map((text): Word => ({ text, drawing: drawings[text] })) as [Word, Word], rhyme, ...(story.length && { story }) });
    (async () => { for (const p of story) await line(p, language); })().catch(() => {}); // performed during the lesson, one by one, so it plays at once
  });

  function find(count: number) {
    const l = lesson!.page.letter;
    setRound({ choices: findChoices(l, pages.map((p) => p.letter), count, language), wrong: [], right: false });
    go("find"); play(nameOf(l, language));
  }
  function saidIt() {
    hush();
    if (step < lesson!.page.words.length && !(lesson!.review && step === 0)) setStep(step + 1); else find(2);
  }
  async function choose(l: string) {
    if (round.right || round.wrong.includes(l)) return;
    if (l !== lesson!.page.letter) { setRound({ ...round, wrong: [...round.wrong, l] }); play(nameOf(lesson!.page.letter, language)); return; }
    setRound({ ...round, right: true });
    play(nameOf(l, language));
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

  const letter = lesson?.page.letter ?? "";
  const color = screen === "story" && tale ? paper(tale.story.letter) : screen === "learn" || screen === "find" || screen === "done" ? paper(letter)
    : screen === "book" && open ? paper(open.letter) : screen === "check" && draft?.words[0] ? paper(draft.words[0]) : "paper-home";

  const pageView = (p: Page) => (
    <article className="sheet">
      <button className="sheet-letter write" onClick={() => play(nameOf(p.letter, language))}>{p.letter}</button>
      <div className={`sheet-words n${p.words.length}`}>{p.words.map((w) => (
        <button key={w.text} onClick={() => play(phrase(w.text, language, p.letter))}><Picture word={w.text} drawing={w.drawing} /><span>{w.text}</span></button>))}</div>
      {p.rhyme && <button className="rhyme" onClick={() => play(p.rhyme)}>{p.rhyme}{listenIcon}</button>}
    </article>);

  return (
    <main ref={top} className={`scene at-${screen} ${color}`} aria-busy={busy}>
      {screen === "home" && <>
        <Top at="letters" />
        <div className="half">
        <h1>{t("Letters")}</h1>
        <p className="lead">{t("One {language} letter a day, from what your child did today.")}</p>
        {loaded && <button className="main" onClick={startToday}>
          {needsWarmUp ? <>{t("Start today")} · <span lang={tag}>{latest!.letter}</span></> : t("Tell today's story")}</button>}
        {loaded && needsWarmUp && <p className="small">{t("First, last time's letter")}</p>}
        </div>
        <div className="half also">
        <a className="wide link" href="/stories">{t("Story time")}</a>
        <button className="wide" onClick={() => { setOpen(null); go("book"); }}>{t("Letter book")}{pages.length > 0 && ` · ${num(pages.length)}`}</button>
        </div>
        <section className="abc">
          <header><h2>{t("All {n} letters", { n: num(abc.letters.length) })}</h2>
            <p className="small">{met.size > 0 ? t("Learned: {n} of {all}", { n: num(met.size), all: num(abc.letters.length) }) : t("Tap any letter to learn it.")}</p></header>
          {GROUPS.map((g) => <div key={g}><h3>{t(HEADS[g])}</h3><div className="letters">{abc.alphabet[g].map((x) => { const word = x.words.find(hasPicture) ?? x.words[0]; return (
            <button key={x.letter} lang={tag} className={`tile ${paper(x.letter)}`} data-done={met.has(x.letter) || undefined} onClick={() => begin(x)} aria-label={[x.letter, x.words.join(", ")].filter(Boolean).join(": ")}>
              <span>{x.letter}</span>{word && <><Picture word={word} /><b>{word}</b></>}{met.has(x.letter) && <Tick />}</button>); })}</div></div>)}
        </section>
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
          <div className="two"><div>
          <div className="check-letter" aria-label={t("Letter")}>{first}</div>
          {draft.words.map((w, i) => <div className="check-word" key={i}>
            <label className="field">{t(i ? "Second word" : "First word")}{draft.fromNote && <em>{draft.fromNote[i] ? t("from your note") : t("from the ready words")}</em>}
              <input lang={tag} value={w} maxLength={14} aria-invalid={!ok[i] || twins} onChange={(e) => {
                const next = [...draft.words] as [string, string]; next[i] = e.target.value;
                setDraft({ ...draft, words: next, fromNote: undefined, rhymes: [] });
                wanted.current++; setWriting({ parts: [], text: "", busy: false });
              }} /></label>
            {hasPicture(words[i]) ? <Picture word={words[i]} /> : ok[i] && <div><p className="small">{t("No picture for this one. Draw it together, or leave it blank.")}</p>
              <DrawPad key={words[i]} word={words[i]} clear={t("Clear")} onDraw={(d) => setDrawings((x) => ({ ...x, [words[i]]: d }))} /></div>}
          </div>)}
          {(ok.includes(false) || twins) && <p className="problem">{t("Use two different words that both start with “{letter}”. A consonant must have no vowel sign or conjunct, as in {examples}.", { letter: first, examples: abc.examples.join(", ") })}</p>}</div><div className="pane">
          <label className="field">{t("Rhyme")}
            <textarea rows={3} maxLength={130} lang={tag} value={draft.rhyme} onChange={(e) => setDraft({ ...draft, rhyme: e.target.value })} /></label>
          <button className="text" disabled={busy || ok.includes(false) || twins} onClick={() => {
            const i = draft.rhymes.indexOf(draft.rhyme);
            if (i + 1 < draft.rhymes.length) setDraft({ ...draft, rhyme: draft.rhymes[i + 1] }); else newRhymes();
          }}>{t("Show another rhyme")}</button>
          <label className="field">{t("The story")}
            <textarea rows={7} maxLength={900} lang={tag} value={writing.text} disabled={writing.busy} placeholder={writing.busy ? t("Writing a story…") : ""} onChange={(e) => setWriting({ ...writing, text: e.target.value })} /></label>
          <p className="small">{t("Read it before your child hears it. Change it if you like, or clear it to leave it out.")}</p>
          <button className="text" disabled={busy || writing.busy || ok.includes(false) || twins} onClick={() => { setProblem(""); writeStory(words); }}>{t(writing.busy ? "Writing a story…" : writing.text ? "Write another story" : "Write a story")}</button>
          {say2}
          <button className="go" disabled={busy || ok.includes(false) || twins} onClick={approve}>{busy ? t("Getting it ready…") : t("Looks good, start")}</button></div></div>
        </>;
      })()}

      {screen === "learn" && lesson && (() => {
        const w = step ? lesson.page.words[step - 1] : null;
        const name = nameOf(letter, language), text = w ? phrase(w.text, language, letter) : name, [before, hit, after] = w ? mark(w.text, letter, language) : [];
        return <>
          <header>{back()}<h1 className="quiet">{lesson.review ? t("Last time's letter") : t("Tap to listen")}</h1></header>
          <button key={step} className="card" onClick={() => setCue(cue + 1)} aria-label={text}>
            {w ? <><Picture word={w.text} drawing={w.drawing} /><span className="card-word write">{before}<b>{hit}</b>{after}</span></> : <span className={`big write ${letter.length > 1 ? "is-wide" : ""}`}>{letter}</span>}
            {listenIcon}
          </button>
          <div className="half">
          <p className="center">{t("Parent: ask your child to say “{text}”", { text })}</p>
          {!lesson.page.words.length && <p className="center small">{t("No everyday word is written with this letter. Learn to know it when you see it.")}</p>}
          <SayAlong item={{ id: `${lesson.page.id} ${step}`, kind: w || name !== letter ? "word" : "letter", text, forms: w ? [w.text] : [...new Set([name, letter])] }} language={language} t={t} cue={cue} onAgain={() => setCue(cue + 1)} onNext={saidIt} />
          </div>
        </>;
      })()}

      {screen === "find" && <>
        <header>{back()}<h1 className="quiet">{t("Which letter?")}</h1></header>
        <button className="hear" onClick={() => play(nameOf(letter, language))} aria-label={t("Hear it again")}>{listenIcon}</button>
        <div className={`choices n${round.choices.length}`}>{round.choices.map((l) => (
          <button key={l} disabled={round.wrong.includes(l) || (round.right && l !== letter)} className={round.right && l === letter ? "right" : ""} onClick={() => choose(l)}>{l}</button>))}</div>
        {say2}
        <div className="after" aria-live="polite">{round.right ? <button className="go" onClick={afterRound}>{t("Well done! Next")}</button>
          : round.wrong.length > 0 && <p className="lead">{t("Let's listen once more.")}</p>}</div>
      </>}

      {screen === "done" && lesson && <>
        <header><h1>{t("Today's page is ready")}</h1></header>
        <div className="two">{pageView(lesson.page)}<div className="pane">
        {say2}
        {storyOf(lesson.page) && <button className="main" onClick={() => tellStory(storyOf(lesson.page)!, "done", lesson.page)}>{t("Hear the story")}</button>}
        <button className="go" onClick={() => { setOpen(null); go("book"); }}>{t("See it in the book")}</button>
        <button className="text" onClick={() => go("home")}>{t("Back to start")}</button></div></div>
      </>}

      {screen === "stories" && <>
        <Top at="stories" />
        <h1>{t("Story time")}</h1>
        <p className="lead">{t("Very short stories, told by a voice that laughs, whispers and calls out.")}</p>
        <div className="tiles">{[...pages.filter((p) => p.story?.length).reverse().map((p) => ({ id: p.id, page: p, story: storyOf(p)! })), ...ready(language).map((s) => ({ id: s.letter, page: undefined, story: s }))].map(({ id, page, story }) => {
          const pic = story.words.find((w) => hasPicture(w) || page?.words.find((x) => x.text === w)?.drawing);
          return <button key={id} className={`tile ${paper(story.letter)}`} lang={tag} onClick={() => tellStory(story, "stories", page)}>
            {pic && <Picture word={pic} drawing={page?.words.find((x) => x.text === pic)?.drawing} />}<b>{story.words.join(" · ")}</b>{page && <small>{date(new Date(`${page.day}T12:00`))}</small>}</button>; })}</div>
        <button className="wide" onClick={() => go("tell")}>{t("Make a story from today")}</button>
      </>}

      {screen === "story" && tale && <>
        <header>{back(tale.back)}<h1 className="quiet" lang={tag}>{tale.story.words.join(" · ")}</h1></header>
        <Story story={tale.story} drawings={tale.drawings} onProblem={(e) => setProblem(PROBLEMS[e.message] ? e.message : e.message === "Failed to fetch" ? "offline" : "other")} onNext={{ text: tale.back === "stories" ? "More stories" : "Go on", go: () => go(tale.back) }} />
        {say2}
      </>}

      {screen === "book" && !open && <>
        <header>{back()}<h1>{t("Letter book")}</h1></header>
        {pages.length === 0 ? <p className="lead">{t("No pages yet. Finish a letter and it will be kept here.")}</p>
          : <div className="tiles">{[...pages].reverse().map((p) => (
            <button key={p.id} className={`tile ${paper(p.letter)}`} onClick={() => { go("book"); setOpen(p); }} aria-label={`${p.letter}: ${p.words.map((w) => w.text).join(", ")}`}>
              <span>{p.letter}</span>{p.words[0] && <Picture word={p.words[0].text} drawing={p.words[0].drawing} />}
              <small>{date(new Date(`${p.day}T12:00`))}</small></button>))}</div>}
        <p className="small">{t("The book is kept only in this browser on this phone.")}</p>
      </>}

      {screen === "book" && open && <>
        <header><button className="back" onClick={() => { go("book"); setOpen(null); }} aria-label={t("Back")}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg></button><h1 className="quiet">{t("Tap to listen")}</h1></header>
        <div className="two">{pageView(open)}<div className="pane">
        {say2}
        {storyOf(open) && <button className="go" onClick={() => tellStory(storyOf(open)!, "book", open)}>{t("Hear the story")}</button>}
        <button className="text" onClick={() => { if (confirm(t("Delete this page? This can't be undone."))) { keep(all.filter((p) => p.id !== open.id)); setOpen(null); } }}>{t("Delete this page")}</button></div></div>
      </>}
    </main>
  );
}
