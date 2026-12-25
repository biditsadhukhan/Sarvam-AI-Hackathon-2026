"use client";
import { useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/game/languages";
import type { Origin } from "@/lib/mirror/loans";
import { count } from "@/lib/mirror/read";
import { example, native } from "@/lib/mirror/speech";
import type { T } from "@/lib/messages";
import { family } from "./scene";
import { verse } from "./example";

/** Plays the example sentence once and rests on its last picture. Another language plays its own. */
export function Verse({ language, from, t, num }: { language: Language; from: Record<Origin, string>; t: T; num: (n: number) => string }) {
  const ref = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0), [done, setDone] = useState(false);
  const share = `${num(count(example(language)).percent!)}% ${t("{language}")}`;
  useEffect(() => {
    const canvas = ref.current!, pen = canvas.getContext("2d")!, sharp = Math.min(2, window.devicePixelRatio || 1);
    const words = example(language).map((w) => ({ ...w, to: native(w, language) }));
    let frame = 0, at = 0, last = 0, width = 0, gone = false, scene: ReturnType<typeof verse> | null = null;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches && run === 0) at = Infinity;
    const show = () => { pen.setTransform(sharp, 0, 0, sharp, 0, 0); scene!.draw(pen, Math.min(at, scene!.length)); };
    const step = (now: number) => {
      if (last) at += Math.min(.1, (now - last) / 1000);
      last = now; show();
      if (at < scene!.length) frame = requestAnimationFrame(step); else setDone(true);
    };
    const fit = (faces: string) => { // also when the window changes: the lines are broken again, and the play goes on
      if (box.current!.clientWidth === width) return;
      width = box.current!.clientWidth; last = 0;
      scene = verse(words, { from, share }, faces, width, sharp);
      canvas.width = width * sharp; canvas.height = scene.height * sharp; canvas.style.height = `${scene.height}px`;
      cancelAnimationFrame(frame); frame = requestAnimationFrame(step);
    };
    let watch: ResizeObserver | null = null;
    setDone(false);
    family(words.map((w) => w.text + (w.to ?? "")).join(" ") + Object.values(from).join(" ") + share).then((faces) => {
      if (gone) return;
      watch = new ResizeObserver(() => fit(faces)); watch.observe(box.current!);
    });
    return () => { gone = true; watch?.disconnect(); cancelAnimationFrame(frame); };
  }, [language, share, Object.values(from).join(), run]);
  return <div className="verse" ref={box}>
    <canvas ref={ref} role="img" aria-label={t("Example: the borrowed words of a sentence turn into {language}")} />
    <button className="text" style={{ visibility: done ? "visible" : "hidden" }} onClick={() => setRun(run + 1)}>{t("Play again")}</button>
  </div>;
}
