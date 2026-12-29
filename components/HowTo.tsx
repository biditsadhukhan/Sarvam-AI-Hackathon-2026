"use client";
import { useEffect, useRef, useState } from "react";
import { hush } from "@/lib/audio";
import { isTopic, type TopicId } from "@/lib/guide/topics";
import type { Text } from "@/lib/messages";
import { PROBLEMS } from "./game/shared";
import { tell } from "./guide/Guide";
import { part, person, PlaceIcon, type Place } from "./places";
import { useSettings } from "./useSettings";

/** How each part is used, in three steps. A new part needs its own. */
const HOW: Record<Exclude<Place, "guide">, readonly [Text, Text, Text]> = {
  agent: ["Write or say what they should know.", "Read every line the agent will say, and send them the link.", "Their answer comes back to you: what is clear, and what is not."],
  health: ["Take a photo of the prescription", "Compare what was read with the paper", "A voice explains it in {language} and asks the patient to say it back"],
  challenge: ["Read the funny task.", "Talk for half a minute without English words.", "See your score, and challenge a friend."],
  letters: ["Hold the button and tell what your child did today.", "The app finds a letter and two words from it.", "Your child hears them, says them and finds the letter."],
  stories: ["Choose a picture.", "Listen together, and follow the line that lights up.", "Or make a story from what your child did today."],
  mirror: ["Talk for half a minute, the way you always do.", "See which words you borrowed, and from where.", "Hear an older word for each, and make a clip to share."],
  words: ["Read the hard word.", "Say an easier word for it out loud.", "The words you miss come back sooner."],
  code: ["Paste the link of a project on GitHub or GitLab.", "Follow the work through the map, and open any file.", "Tap a line to hear it explained, or ask a question."],
  practise: ["Listen to the word.", "Say it out loud.", "When you get it right, the next one comes by itself."],
  games: ["Choose a game.", "Say the word before the time runs out.", "See your points on the leaderboard."],
};
const SEEN = "borno-khata-seen";
const seen = () => { try { return (localStorage.getItem(SEEN) ?? "").split(","); } catch { return []; } };

/** "How to use it": a card with the three steps, which can also be heard. With `greet` it opens by itself the first time someone comes to the part. */
export function HowTo({ of, greet }: { of: Place; greet?: boolean }) {
  const { screens, language, t, num } = useSettings(), box = useRef<HTMLDialogElement>(null), card = useRef<HTMLDivElement>(null), [hearing, setHearing] = useState(false), [problem, setProblem] = useState("");
  const { title, about, hue } = part(of);
  const show = () => { box.current?.showModal(); card.current?.focus(); if (!seen().includes(of)) try { localStorage.setItem(SEEN, [...seen(), of].filter(Boolean).join()); } catch {} };
  useEffect(() => { if (greet && of !== "guide" && !seen().includes(of)) show(); }, []);
  if (of === "guide") return null;
  const quiet = () => { if (hearing) hush(); setHearing(false); };
  async function hear() {
    if (hearing) return quiet();
    setHearing(true); setProblem("");
    try { await tell(of as TopicId, screens, language); } catch (e) { const m = (e as Error).message; if (!/NotAllowed|Abort/.test((e as Error).name)) setProblem(PROBLEMS[m] ? m : "other"); }
    setHearing(false);
  }
  return <><button className="how-to" aria-haspopup="dialog" onClick={show}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.300 9.500a2.800 2.800 0 1 1 4 2.500c-1 .500-1.300 1-1.300 2M12 17v.200" /></svg>{t("How to use it")}</button>
    {/* A tap beside the card lands on the dialog itself and closes it. */}
    <dialog className={`how hue-${hue}`} ref={box} aria-label={`${t(title)}. ${t("How to use it")}`} onClose={quiet} onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}><div ref={card} tabIndex={-1}>
      <div className="how-head"><PlaceIcon of={of} /><h2>{t(title)}</h2></div><p>{t(about)}</p>
      <ol className="how-steps">{HOW[of].map((x, i) => <li key={x}><b aria-hidden="true">{num(i + 1)}</b>{t(x)}</li>)}</ol>
      <div role="alert">{problem && <p className="problem">{t(PROBLEMS[problem])}</p>}</div>
      <div className="how-do"><button className="main" onClick={() => box.current?.close()}>{t("Got it")}</button>{isTopic(of) && <button className="wide" aria-pressed={hearing} onClick={hear}>{t(hearing ? "Stop" : "Hear it")}</button>}</div>
    </div></dialog></>;
}
