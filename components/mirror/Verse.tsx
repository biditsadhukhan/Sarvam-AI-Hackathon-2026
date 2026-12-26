"use client";
import { useEffect, useRef, useState } from "react";
import type { Origin } from "@/lib/mirror/loans";
import type { Word } from "@/lib/mirror/read";
import type { T } from "@/lib/messages";
import { family } from "./scene";
import type { Mood } from "../Listener";
import { verse } from "./example";

/** Plays an example sentence once and rests on its last picture. `share` stands under the line, and `label` tells what happens to those who cannot see it. Give it a new key for another sentence. */
export function Verse({ words, from, share, label, t, onMood }: { words: (Word & { to?: string })[]; from: Record<Origin, string>; share: string; label: string; t: T; /** How someone who hears the sentence would look by now. */ onMood?: (m: Mood) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0), [done, setDone] = useState(false);
  useEffect(() => {
    const canvas = ref.current!, pen = canvas.getContext("2d")!, sharp = Math.min(2, window.devicePixelRatio || 1);
    let frame = 0, at = 0, last = 0, width = 0, zoom = 1, gone = false, scene: ReturnType<typeof verse> | null = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches && run === 0) at = Infinity;
    const show = () => { pen.setTransform(sharp * zoom, 0, 0, sharp * zoom, 0, 0); scene!.draw(pen, Math.min(at, scene!.length)); };
    const step = (now: number) => {
      if (last) at += Math.min(.1, (now - last) / 1000);
      last = now; show(); onMood?.(at < scene!.lit ? "listening" : at < scene!.turned - .6 ? "puzzled" : "glad");
      if (at < scene!.length) frame = requestAnimationFrame(step); else setDone(true);
    };
    const fit = (faces: string) => { // also when the window changes: the lines are broken again, and the play goes on
      const grown = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; // the page's text is larger on a big screen, and so is this
      if (gone || !box.current || (box.current.clientWidth === width && grown === zoom)) return;
      width = box.current.clientWidth; zoom = grown; last = 0;
      scene = verse(words, { from, share }, faces, width / zoom, sharp * zoom);
      canvas.width = width * sharp; canvas.height = scene.height * zoom * sharp; canvas.style.height = `${scene.height * zoom}px`;
      cancelAnimationFrame(frame); frame = requestAnimationFrame(step);
    };
    let watch: ResizeObserver | null = null;
    setDone(false);
    family(words.map((w) => w.text + (w.to ?? "")).join(" ") + Object.values(from).join(" ") + share).then((faces) => {
      if (gone) return;
      watch = new ResizeObserver(() => fit(faces)); watch.observe(box.current!);
    });
    return () => { gone = true; watch?.disconnect(); cancelAnimationFrame(frame); };
  }, [share, Object.values(from).join(), run]);
  return <div className="verse" ref={box}>
    <canvas ref={ref} role="img" aria-label={label} />
    <button className="text" style={{ visibility: done ? "visible" : "hidden" }} onClick={() => setRun(run + 1)}>{t("Play again")}</button>
  </div>;
}
