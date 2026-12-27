"use client";
import { LANGUAGES } from "@/lib/game/languages";
import type { Word } from "@/lib/mirror/read";
import { Listener } from "./Listener";
import type { Person } from "./places";
import { useSettings } from "./useSettings";

/** What the app does, in one look: a sentence with its hard words marked, and the same sentence with the easier ones. The listener's face shows the difference. */
export function Example({ words, of, label }: { words: (Word & { to?: string })[]; of: Person; label: string }) {
  const { language, t } = useSettings(), tag = LANGUAGES[language].tag;
  return <figure className="example" aria-label={label}>
    <div className="before"><Listener of={of} mood="puzzled" /><blockquote><small>{t("You said")}</small>
      <p lang={tag}>{words.map((w, i) => <span key={i}>{w.to ? <mark>{w.text}</mark> : w.text} </span>)}</p></blockquote></div>
    <div className="after-it"><Listener of={of} mood="glad" /><blockquote><small>{t("Say this instead")}</small>
      <p lang={tag}>{words.map((w, i) => <span key={i}>{w.to ? <mark>{w.to}</mark> : w.text} </span>)}</p></blockquote></div>
  </figure>;
}
