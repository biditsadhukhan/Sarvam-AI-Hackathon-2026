"use client";
import { useEffect, useState, type CSSProperties } from "react";
import type { Text } from "@/lib/messages";
import { useSettings } from "../useSettings";
import { PROBLEMS } from "./shared";

type Row = { rank: number; nickname: string; score: number; you: boolean };
const LEVELS: Text[] = ["Starter", "Learner", "Regular", "Expert", "Master"];

/** One language's leaderboard, over every game. `id` is only for a player without an account; the server knows who is logged in. `fresh` loads it again. */
export function Board({ id, fresh, words }: { id?: string; fresh?: unknown; /** Also show how many of the word game's words they know. */ words?: boolean }) {
  const { language, t, num } = useSettings();
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [scores, setScores] = useState<{ rows: Row[]; known: number; of: number } | null>(null), [ready, setReady] = useState(false);
  useEffect(() => {
    let late = false;
    fetch(`/game/leaderboard?language=${language}&period=${period}`, id ? { headers: { "x-user-id": id } } : {})
      .then(async (r) => { const out = await r.json(); if (!late) setScores(r.ok ? out : null); })
      .catch(() => { if (!late) setScores(null); }).finally(() => { if (!late) setReady(true); });
    return () => { late = true; };
  }, [language, period, id, fresh]);
  const top = Math.max(1, ...(scores?.rows ?? []).map((x) => x.score));
  return <section className="board">
    <h2>{t("Leaderboard")}</h2>
    <div className="tabs">{(["week", "all"] as const).map((p) => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>{p === "week" ? t("This week") : t("All time")}</button>)}</div>
    {!scores ? ready && <p className="small">{t(PROBLEMS.no_db)}</p> : <>
      {scores.rows.length === 0 ? <p>{t("Nobody has scored yet. Be the first!")}</p>
        : <ol>{scores.rows.map((r) => <li key={r.rank} className={r.you ? "you" : ""} style={{ "--part": r.score / top } as CSSProperties}><span>{num(r.rank)}</span><b>{r.nickname}{r.you && ` (${t("you")})`}</b><i aria-hidden="true" /><span>{num(r.score)}</span></li>)}</ol>}
      {words && scores.of > 0 && <p>{t("Your {language}")}: <b>{t(LEVELS[Math.floor((scores.known / scores.of) * 4)])}</b> · {t("{known} of {all} words", { known: num(scores.known), all: num(scores.of) })}</p>}
    </>}
  </section>;
}
