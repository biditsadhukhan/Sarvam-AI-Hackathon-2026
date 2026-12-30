"use client";
import { useEffect, useState } from "react";
import { FEELINGS, recording, SCENES, type Feeling, type SceneId } from "@/lib/feelings";
import { LANGUAGES } from "@/lib/game/languages";
import { hush, play } from "@/lib/audio";
import { useSettings } from "../useSettings";

const dot = (x: number) => <path d={`M${x} 9.5h.01`} />;
/** Happy, sad and angry are from Lucide (lucide.dev, ISC License); scared is made to match. */
const FACES: Record<Feeling, React.ReactNode> = {
  happy: <>{dot(9)}{dot(15)}<path d="M8 14s1.5 2 4 2 4-2 4-2" /></>,
  sad: <>{dot(9)}{dot(15)}<path d="M16 16s-1.5-2-4-2-4 2-4 2" /></>,
  angry: <><path d="M9 10.5h.01M15 10.5h.01M7.5 8L10 9M14 9l2.5-1" /><path d="M16 16s-1.5-2-4-2-4 2-4 2" /></>,
  fear: <><path d="M9 10.5h.01M15 10.5h.01M7 8l2.5-1M17 8l-2.5-1" /><ellipse cx="12" cy="15.7" rx="1.9" ry="2.2" /></>,
};

/** One sentence in four voices. What people understand is in the voice too, and a child picks that up at home. The recordings are ready, so nothing is sent. */
export function Feelings({ scene }: { scene: SceneId }) {
  const { language, screens, t } = useSettings(), tag = LANGUAGES[language].tag, said = SCENES[scene], home = t("A child learns this at home, from mother, father and grandparents."), [on, setOn] = useState<Feeling | null>(null);
  useEffect(() => hush, []);
  const hear = async (id: Feeling) => {
    if (on === id) return hush();
    setOn(id);
    await play(recording(language, scene, id)).catch(() => {});
    setOn((now) => (now === id ? null : now));
  };
  return <section id="feelings" className="feelings"><h2>{t("Same words, four feelings")}</h2>
    <p className="lead">{scene === "did" ? home : t("People do not understand by the words alone.")} {t("Tap a feeling, and hear how the same sentence means something else.")}</p>
    <div className="felt"><blockquote><p lang={tag}>{said.said[language]}</p>{screens !== language && <small>{t(said.english)}</small>}</blockquote>
      <ul>{FEELINGS.map((f) => <li key={f.id} className={`hue-${f.hue}`}><button aria-pressed={on === f.id} onClick={() => hear(f.id)}>
        <svg className={`feel-face as-${f.id}`} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" />{FACES[f.id]}</svg>
        <span><b>{t(f.name)}</b>{t(said.means[f.id])}</span>
        <svg className="sound" viewBox="0 0 24 24" aria-hidden="true">{on === f.id ? <path className="bars" d="M5 10v4M9.7 6v12M14.3 8v8M19 10v4" /> : <path d="M8 5.500v13l10.5-6.500z" />}</svg></button></li>)}</ul></div>
    {scene === "came" && <p className="so">{home}</p>}
    <p className="small">{t("The voice is Sarvam's latest TTS model. It does not only read the words, it acts them.")}</p></section>;
}
