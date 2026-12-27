"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { M, Strokes } from "../Strokes";
import { GamePicture } from "./GamePicture";

type Num = (n: number) => string;
/** The idea of the game in one picture: a thing, the borrowed word for it, and its own word. */
export const Hero = ({ from, to }: { from: string; to: string }) => <div className="hero">
  <GamePicture id="chair" label="" />
  <p><span>{from}</span>
    <svg className="arrow" viewBox="0 0 64 20" aria-hidden="true"><path d="M3 10h54M49 3l9 7-9 7" stroke={M.grey} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
    <b>{to}</b></p>
</div>;

const ICONS = {
  name: <Strokes of={[["M8 6h32v24H8z", M.blue, .2], ["M18 24l7-9 9 9z", M.blue, .5], ["M8 35q0 4 4 4h8q4 0 4 4 0-4 4-4h8q4 0 4-4", M.ink]]} />,
  swap: <Strokes of={[["M8 18q16-18 32 0M40 8v10H30", M.gold], ["M40 30q-16 18-32 0M8 40V30h10", M.ink]]} />,
};
export const ModeIcon = ({ mode }: { mode: keyof typeof ICONS }) => <svg className="icon" viewBox="0 0 48 48" aria-hidden="true">{ICONS[mode]}</svg>;

/** Time left, as a bar that runs out. */
export const TimeLeft = ({ ms }: { ms: number }) => <div className="time" aria-hidden="true" style={{ "--limit": `${ms}ms` } as CSSProperties}><i /></div>;

/** The player's own voice, as bars that move with it. It shows that the microphone hears something. */
export function VoiceGraph({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, pen = canvas?.getContext("2d");
    if (!canvas || !pen || !stream || typeof AudioContext === "undefined") return;
    let frame = 0, level = 0;
    const audio = new AudioContext();
    const ear = audio.createAnalyser();
    ear.fftSize = 1024; ear.smoothingTimeConstant = 0;
    audio.createMediaStreamSource(stream).connect(ear);
    const wave = new Float32Array(ear.fftSize);
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      ear.getFloatTimeDomainData(wave);
      const peak = wave.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
      level += (Math.max(peak, .06) - level) * .2; // quiet and loud voices both fill the picture
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, w, h);
      const bars = Math.max(12, Math.floor(w / 14)), each = Math.floor(wave.length / bars);
      pen.strokeStyle = getComputedStyle(canvas).color; pen.lineWidth = 6; pen.lineCap = "round"; pen.beginPath();
      for (let i = 0; i < bars; i++) {
        let loud = 0;
        for (let j = 0; j < each; j++) loud = Math.max(loud, Math.abs(wave[i * each + j]));
        const x = (w * (i + .5)) / bars, half = 2 + Math.min(1, loud / level) * Math.sin((Math.PI * (i + .5)) / bars) * (h / 2 - 6); // lower towards the ends
        pen.moveTo(x, h / 2 - half); pen.lineTo(x, h / 2 + half);
      }
      pen.stroke();
    };
    draw();
    return () => { cancelAnimationFrame(frame); audio.close().catch(() => {}); };
  }, [stream]);
  return <canvas className="voice" ref={ref} aria-hidden="true" />;
}

/** The round as columns: points added up, word by word. */
export function ScoreGraph({ marks, num, label }: { marks: number[]; num: Num; label: string }) {
  let sum = 0;
  const totals = marks.map((m) => (sum += m)), top = Math.max(sum, 1), step = 344 / marks.length, wide = Math.min(44, step * .62);
  return <svg className="graph" viewBox="0 0 360 236" role="img" aria-label={label}>
    <path d="M8 200h344" stroke="var(--rule)" strokeWidth="2" />
    {totals.map((v, i) => { const x = 8 + step * (i + .5), high = Math.max(4, (v / top) * 160), r = Math.min(8, high); return <g key={i}>
      <path d={`M${x - wide / 2} 200v${r - high}q0 ${-r} ${r} ${-r}h${wide - 2 * r}q${r} 0 ${r} ${r}v${high - r}z`} fill="var(--easy)" />
      <text x={x} y={192 - high} textAnchor="middle" className="sum">{num(v)}</text><text x={x} y="224" textAnchor="middle">{num(i + 1)}</text></g>; })}
  </svg>;
}
