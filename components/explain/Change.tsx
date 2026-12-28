"use client";
import { useState } from "react";
import { APP_NAME } from "@/lib/brand";
import type { Text } from "@/lib/messages";
import { useSettings } from "../useSettings";

/** One try: its hard words, and how many of the points she could say back. Null when that was not found out, or the app gave the answers. */
export type Shot = { hard: number | null; took: number | null };

/** The first time beside this time. It only counts, and says so when a number went up instead of down. */
export function Change({ title, of, before, now, example }: { title: Text; of: number; before: Shot; now: Shot; /** The app's own sentences, not the speaker's. */ example: boolean }) {
  const { t, num } = useSettings(), [busy, setBusy] = useState(false), [problem, setProblem] = useState(false);
  const rows: { name: string; was: string | null; is: string | null; good: boolean }[] = [
    { name: t("Words that were hard for them"), was: before.hard === null ? null : num(before.hard), is: now.hard === null ? null : num(now.hard), good: (now.hard ?? 0) < (before.hard ?? 0) },
    { name: t("What they understood"), was: before.took === null ? null : `${num(before.took)}/${num(of)}`, is: now.took === null ? null : `${num(now.took)}/${num(of)}`, good: (now.took ?? 0) > (before.took ?? of) || (before.took === null && now.took === of) }].filter((r) => r.is !== null);
  async function share() {
    setBusy(true); setProblem(false);
    try {
      const file = new File([await draw([t("Before and after"), t(title)], [t("First time"), t("This time")], rows, `${APP_NAME} · ${location.host}`)], "before-and-after.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {}); // closing the share sheet is not a problem
      else { const url = URL.createObjectURL(file), a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
    } catch { setProblem(true); }
    setBusy(false);
  }
  return <section className="change"><h2>{t("Before and after")}</h2>
    <table><thead><tr><td /><th scope="col">{t("First time")}</th><th scope="col">{t("This time")}</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.name}><th scope="row">{r.name}</th><td>{r.was ?? "–"}</td><td className={r.good ? "good" : undefined}>{r.is}</td></tr>)}</tbody></table>
    {example ? <p className="small">{t("These are the app's example sentences. Say it in your own words to see your own numbers.")}</p>
      : <button className="wide" disabled={busy} onClick={share}>{t("Share as a picture")}</button>}
    {problem && <p className="problem" role="alert">{t("That did not work. Try again in a moment.")}</p>}</section>;
}

/** The same numbers as a square picture. It has no word of what was said. */
async function draw([title, lesson]: string[], heads: string[], rows: { name: string; was: string | null; is: string | null; good: boolean }[], foot: string): Promise<Blob> {
  const W = 1080, c = document.createElement("canvas"), pen = c.getContext("2d")!, font = getComputedStyle(document.body).fontFamily, pad = 80;
  await document.fonts.ready;
  c.width = c.height = W;
  /** Smaller until it fits: a heading can be twice as long in another language. */
  const put = (text: string, x: number, y: number, size: number, weight: number, colour: string, most: number, align: CanvasTextAlign = "left") => {
    do pen.font = `${weight} ${size}px ${font}`; while (pen.measureText(text).width > most && (size -= 2) > 18);
    pen.fillStyle = colour; pen.textAlign = align; pen.fillText(text, x, y);
  };
  pen.fillStyle = "#08775a"; pen.fillRect(0, 0, W, W);
  put(title, pad, 145, 84, 800, "#fff", W - 2 * pad); put(lesson, pad, 245, 46, 500, "#cdeade", W - 2 * pad);
  pen.fillStyle = "#fff"; pen.beginPath(); pen.roundRect(pad - 20, 300, W - 2 * pad + 40, 620, 48); pen.fill();
  heads.forEach((h, i) => put(h, 340 + i * 400, 375, 40, 600, "#55636c", 360, "center"));
  rows.forEach((r, i) => {
    const y = rows.length === 1 ? 560 : 510 + i * 260;
    put(r.was ?? "–", 340, y + 40, 130, 800, "#83959b", 340, "center"); put("→", 540, y + 30, 80, 600, "#83959b", 100, "center"); put(r.is!, 740, y + 40, 130, 800, r.good ? "#08775a" : "#17242b", 340, "center");
    put(r.name, W / 2, y + 110, 42, 600, "#17242b", W - 2 * pad - 40, "center");
  });
  put(foot, W / 2, 1010, 40, 600, "#fff", W - 2 * pad, "center");
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  if (!out) throw new Error("other");
  return out;
}
