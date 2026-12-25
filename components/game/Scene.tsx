"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { M, Strokes } from "../Strokes";
import { GamePicture } from "./GamePicture";

type Num = (n: number) => string;
/** A curly brace, w wide and 24 tall. */
const brace = (w: number) => `M2 2q0 10 12 10H${w / 2 - 12}q12 0 12 10 0-10 12-10H${w - 14}q12 0 12-10`;

/** The idea of the game in one picture: a thing, the borrowed word for it, and its own word. */
export const Hero = ({ from, to }: { from: string; to: string }) => <div className="hero">
  <GamePicture id="chair" label="" />
  <svg className="brace" viewBox="0 0 240 24" aria-hidden="true"><path className="stroke" d={brace(240)} pathLength={1} stroke={M.grey} fill="none" /></svg>
  <p><span className="write">{from}</span>
    <svg className="arrow" viewBox="0 0 64 20" aria-hidden="true"><path className="stroke" d="M2 10h56M50 3l9 7-9 7" pathLength={1} stroke={M.white} fill="none" /></svg>
    <b className="write">{to}</b></p>
</div>;

const ICONS = {
  name: <Strokes of={[["M8 6h32v24H8z", M.blue, .2], ["M18 24l7-9 9 9z", M.blue, .5], ["M8 35q0 4 4 4h8q4 0 4 4 0-4 4-4h8q4 0 4-4", M.white]]} />,
  swap: <Strokes of={[["M8 18q16-18 32 0M40 8v10H30", M.gold], ["M40 30q-16 18-32 0M8 40V30h10", M.white]]} />,
  talk: <Strokes of={[["M4 24h40", M.grey], ["M4 24q5-20 10 0t10 0 10 0 10 0", M.teal]]} />,
  upload: <Strokes of={[["M24 32V8M15 17l9-9 9 9", M.purple], ["M6 40h36M6 36v8M18 37v6M30 37v6M42 36v8", M.white]]} />,
};
export const ModeIcon = ({ mode }: { mode: keyof typeof ICONS }) => <svg className="icon" viewBox="0 0 48 48" aria-hidden="true">{ICONS[mode]}</svg>;

/** Time left, as a pointer moving along a number line marked in seconds. */
export function NumberLine({ ms, num }: { ms: number; num: Num }) {
  const step = ms > 10_000 ? 5 : 1, n = Math.floor(ms / 1000 / step);
  return <div className="time" aria-hidden="true" style={{ "--limit": `${ms}ms` } as CSSProperties}>
    <i /><u />
    {Array.from({ length: n + 1 }, (_, k) => <span key={k} style={{ left: `${(100_000 * k * step) / ms}%` }}>{n > 6 && k % 2 ? "" : num(k * step)}</span>)}
  </div>;
}

/** The player's own voice, plotted live. It shows that the microphone hears something. */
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
      level += (Math.max(peak, .06) - level) * .2; // quiet and loud voices both fill the graph
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, w, h);
      pen.beginPath();
      const points = 120, each = Math.floor(wave.length / points);
      for (let i = 0; i <= points; i++) {
        let y = 0;
        for (let j = 0; j < each; j++) y += wave[Math.min(i * each + j, wave.length - 1)];
        y = (y / each / level) * Math.sin((Math.PI * i) / points); // the ends stay on the axis
        pen[i ? "lineTo" : "moveTo"]((w * i) / points, h / 2 - Math.max(-1, Math.min(1, y)) * h * .44);
      }
      pen.strokeStyle = M.blue; pen.lineWidth = 3; pen.lineJoin = "round"; pen.stroke();
    };
    draw();
    return () => { cancelAnimationFrame(frame); audio.close().catch(() => {}); };
  }, [stream]);
  return <canvas className="voice" ref={ref} aria-hidden="true" />;
}

/** The round as a graph: points added up, word by word. */
export function ScoreGraph({ marks, num, label }: { marks: number[]; num: Num; label: string }) {
  let sum = 0;
  const totals = [0, ...marks.map((m) => (sum += m))];
  const step = [50, 100, 200, 250].find((s) => s * 4 >= sum) ?? 500, top = step * 4;
  const x = (i: number) => 48 + (i * 268) / marks.length, y = (v: number) => 200 - (v / top) * 170;
  return <svg className="graph" viewBox="0 0 360 236" role="img" aria-label={label}>
    {[1, 2, 3, 4].map((k) => <g key={k}><path d={`M48 ${y(k * step)}h296`} stroke={M.blue} strokeOpacity=".28" /><text x="40" y={y(k * step) + 5} textAnchor="end">{num(k * step)}</text></g>)}
    <path className="stroke" d="M48 206V16M42 24l6-9 6 9M42 200h308M341 194l9 6-9 6" pathLength={1} stroke={M.white} fill="none" />
    {marks.map((_, i) => <g key={i}><path d={`M${x(i + 1)} 195v10`} stroke={M.white} strokeWidth="2" /><text x={x(i + 1)} y="226" textAnchor="middle">{num(i + 1)}</text></g>)}
    <path className="stroke late" d={`M${totals.map((v, i) => `${x(i)} ${y(v)}`).join("L")}`} pathLength={1} stroke={M.yellow} fill="none" />
    {totals.slice(1).map((v, i) => <circle key={i} cx={x(i + 1)} cy={y(v)} r="5" fill={M.yellow} />)}
  </svg>;
}
