"use client";
import { useState } from "react";
import type { Form } from "@/lib/game/judge";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import type { LearnLine, Say } from "@/lib/game/repeat";
import { GamePicture } from "./game/GamePicture";
import { Languages } from "./FirstRun";
import { SayAlong } from "./SayAlong";
import { useSettings } from "./useSettings";

export type Lessons = Record<Language, { words: { id: string; native: Form[] }[]; lines: LearnLine[] }>;
type Card = Say & { roman: string; en: string };

const back = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>;

/** Hear a word or a sentence and say it back. No points: it shows the answers that the word game asks for. */
export function Learn({ lessons, drafts }: { lessons: Lessons; drafts: boolean }) {
  const { language, t, num } = useSettings();
  const [kind, setKind] = useState<"word" | "line" | null>(null);
  const [at, setAt] = useState(0);
  const [cue, setCue] = useState(0);
  const { words, lines } = lessons[language];
  const cards: Card[] = kind === "line"
    ? lines.map((l) => ({ id: l.id, kind: "line", text: l.text, forms: [l.text], roman: l.roman, en: l.en }))
    : words.map((w) => ({ id: w.id, kind: "word", text: w.native[0].text, forms: w.native.flatMap((f) => [f.text, f.roman]), roman: w.native[0].roman, en: w.id }));
  const card = cards[at];
  const open = (k: typeof kind) => { setKind(k); setAt(0); window.scrollTo(0, 0); };

  if (!kind || !card) return <main className="scene on-pick">
    <header>{kind ? <button className="back" onClick={() => open(null)} aria-label={t("Back")}>{back}</button> : <a className="back" href="/" aria-label={t("Back")}>{back}</a>}
      <h1>{kind ? t("You reached the end!") : t("Listen and repeat")}</h1><Languages /></header>
    <div className="half">
      <p className="lead">{t("Listen, then say it. When you get it right, the next one comes by itself. You can also tap Next.")}</p>
    </div>
    <div className="kinds">
      {words.length + lines.length === 0 && <p className="problem">{t("The words are still being checked.")}</p>}
      {words.length > 0 && <button className="go" onClick={() => open("word")}>{t("Words")} · {num(words.length)}</button>}
      {lines.length > 0 && <button className="go" onClick={() => open("line")}>{t("Sentences")} · {num(lines.length)}</button>}
      <a className="wide link" href="/game/play">{t("Word game")}</a>
      {drafts && <p className="small">{t("Test version: some words and sentences have not been reviewed yet.")}</p>}
    </div>
  </main>;

  return <main className="scene on-learn">
    <header><button className="back" onClick={() => open(null)} aria-label={t("Back")}>{back}</button>
      <h1 className="quiet">{kind === "line" ? t("{language} sentences") : t("{language} words")}</h1><span className="count">{num(at + 1)}/{num(cards.length)}</span></header>
    <button key={card.id} className="card" onClick={() => setCue(cue + 1)} aria-label={t("{word}: {meaning}. Hear it again", { word: card.roman, meaning: card.en })}>
      {kind === "word" && <GamePicture id={card.id} label="" />}
      <span lang={LANGUAGES[language].tag} className={`write ${kind === "line" ? "card-line" : "card-word"}`}>{card.text}</span>
      <span className="card-roman">{card.roman}</span>
      <small className="small">{card.en}</small>
    </button>
    <SayAlong item={card} language={language} t={t} cue={cue} onAgain={() => setCue(cue + 1)} onNext={() => setAt(at + 1)} />
  </main>;
}
