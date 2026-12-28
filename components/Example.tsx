"use client";
import { useState } from "react";
import { LANGUAGES } from "@/lib/game/languages";
import type { Word } from "@/lib/mirror/read";
import { Listener } from "./Listener";
import type { Person } from "./places";
import { moodAt, Swap, turn } from "./Swap";
import { useSettings } from "./useSettings";

/** What the app does, to try with a finger: each hard word of a sentence turns into the easier one, and the listener's face follows. */
export function Example({ words, of, label, borrowed }: { words: (Word & { to?: string })[]; of: Person; label: string; /** The marked words come from another language. They need not be hard. */ borrowed?: true }) {
  const { language } = useSettings();
  return <Sentence key={language} {...{ words, of, label, borrowed }} />;
}
function Sentence({ words, of, label, borrowed }: Parameters<typeof Example>[0]) {
  const { language, t } = useSettings(), [turned, setTurned] = useState<number[]>([]), all = words.filter((w) => w.to).length, done = turned.length >= all;
  return <div className="example" role="group" aria-label={label}>
    <div data-done={done || undefined}><Listener of={of} mood={moodAt(turned.length, all)} /><blockquote><small>{t(done ? "Say this instead" : "You said")}</small>
      <p lang={LANGUAGES[language].tag}>{words.map((w, i) => <span key={i}>{w.to ? <Swap said={w.text} easy={w.to} turned={turned.includes(i)} onTurn={() => setTurned(turn(turned, i))} /> : w.text} </span>)}</p></blockquote></div>
    <p className="hint-line">{borrowed ? t(done ? "The same sentence, only in {language}." : "Tap an orange word to see it in {language}.") : t(done ? "The same message, in everyday words." : "Tap an orange word to see the everyday word.")}</p>
  </div>;
}
