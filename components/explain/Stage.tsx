"use client";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { ROUNDS, type Hearer } from "@/lib/quick";
import { Listener } from "../Listener";
import { useSettings } from "../useSettings";
import "./stage.css";

const WHITE = "#fff", INK = "#33454f", HAND = "var(--ink)", COIN = "#f0b323", GREY = "#9fb0b8";
const at = (i: number) => ({ "--i": i }) as CSSProperties;
const line = (d: string, color: string, width = 3) => <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
const Coin = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => <><circle cx={x} cy={y} r={r} fill={COIN} stroke="#b9820f" strokeWidth="1.6" /><path d={`M${x - 3} ${y - 3.5}h6M${x - 3} ${y - .8}h6M${x - 2.5} ${y - 3.5}c5 0 5 5 0 5l4 3.5`} fill="none" stroke="#7d5605" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></>;
const Tick = ({ x, y }: { x: number; y: number }) => line(`M${x - 6} ${y}l4.5 5 8.5-10`, "var(--easy)", 3.6);
const Web = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`} opacity=".75"><g className="late">{line("M0 0l34-4M0 0l28 14M0 0l14 26M12-1.500q4 6-1 7t-5 5M24-3q6 9-3 13t-10 11", GREY, 1.5)}</g></g>;
const DAYS = [0, 1, 2, 3, 4, 5, 6];

/** Where it was said: the two of them, what you say, and a yes. */
function Told({ who }: { who: Hearer }) {
  return <>
    {who === "patient" && <><g transform="translate(14 10)"><rect width="46" height="34" rx="5" fill="var(--paper)" />{line("M8 18h7l4-8 6 15 4-7h9", "var(--red)", 2.6)}</g><path d="M186 136h38v16h-38z" fill="var(--paper)" />{line("M192 142h20M192 147h14", GREY, 1.8)}</>}
    {who === "grandmother" && <><g transform="translate(14 8)"><rect width="40" height="36" rx="4" fill="#b98a4e" /><rect x="5" y="5" width="30" height="26" fill="#cfe6ee" /><path d="M5 31l10-13 8 8 5-5 7 10z" fill="#7fae6b" /></g><rect x="190" y="142" width="34" height="9" rx="3" fill={INK} /></>}
    {who === "customer" && <><g transform="translate(14 10)"><rect width="46" height="34" rx="4" fill="var(--paper)" stroke={COIN} strokeWidth="3" />{line("M12 12h22M16 20h14", GREY, 2)}</g><path d="M178 134h48l8 18h-52z" fill="var(--paper)" />{line("M188 140h28M190 146h22", GREY, 1.8)}{line("M236 132l-12 14", "var(--hue)", 3.5)}</>}
    <Listener of={who} mood="glad" nods x="2" y="20" width="148" height="148" />
    <g className="hue-purple"><Listener of="me" mood="glad" x="252" y="20" width="148" height="148" /></g>
    <g className="pop" style={{ "--from": "262px 60px" } as CSSProperties}><path d="M154 10h92a14 14 0 0 1 14 14v18a14 14 0 0 1-3 9l12 10-22-5h-93a14 14 0 0 1-14-14V24a14 14 0 0 1 14-14z" fill="var(--paper)" />{line("M156 26h34M200 26h44M156 41h52M218 41h22", "var(--hue)", 5)}</g>
    <g className="pop is-after" style={{ "--from": "134px 116px" } as CSSProperties}><path d="M156 74h36a13 13 0 0 1 13 13v18a13 13 0 0 1-13 13h-35l-21 6 8-13a13 13 0 0 1-1-6V87a13 13 0 0 1 13-13z" fill="var(--hue)" />{line("M163 97l8 8 15-17", "var(--on-hue)", 5)}</g>
  </>;
}

/** A week at home with a box of tablets. When it did not come across, she does something about the blood she thinks she has too little of: she eats beetroot. */
function Tablets({ good }: { good: boolean }) {
  const id = useId(), pack = <g className={good ? "out" : undefined}><rect x="164" y="93" width="136" height="57" rx="8" fill="#d5dde1" stroke="#aebcc3" strokeWidth="1.5" />
    {DAYS.map((i) => { const x = i < 4 ? 184 + i * 32 : 200 + (i - 4) * 32, y = i < 4 ? 108 : 135; return <g key={i}><circle cx={x} cy={y} r="10" fill={GREY} /><g className={good ? "gone" : undefined} style={at(i)}><circle cx={x} cy={y} r="10" fill="#e8717d" />{line(`M${x - 5} ${y}h10`, WHITE, 2.2)}</g></g>; })}</g>;
  return <>
    <clipPath id={id}><rect x="160" y="10" width="54" height="56" rx="4" /></clipPath>
    <rect x="156" y="6" width="62" height="64" rx="6" fill="var(--paper)" /><g clipPath={`url(#${id})`}><rect x="160" y="10" width="54" height="56" fill="var(--sky)" /><circle className="sun" cx="187" cy="34" r="11" fill={COIN} /></g>{line("M187 10v56M160 38h54", "var(--paper)", 3)}
    <rect x="228" y="6" width="162" height="73" rx="7" fill="var(--paper)" /><path d="M235 6h148a7 7 0 0 1 7 7v6H228v-6a7 7 0 0 1 7-7z" fill="var(--hue)" />
    {DAYS.map((i) => { const x = 236 + (i % 4) * 37, y = 24 + (i > 3 ? 26 : 0); return <g key={i}><rect x={x} y={y} width="33" height="23" rx="4" fill="color-mix(in srgb, var(--hue) 14%, var(--paper))" /><g className="day" style={at(i)}>{good ? <Tick x={x + 16} y={y + 12} /> : line(`M${x + 11} ${y + 6}l11 11M${x + 22} ${y + 6}l-11 11`, "var(--red)", 3.2)}</g></g>; })}
    <Listener of="patient" mood={good ? "glad" : "puzzled"} x="2" y="20" width="148" height="148" />
    {good ? <><rect x="318" y="108" width="62" height="42" rx="4" fill="#f3ead8" /><path d="M318 122h62v12h-62z" fill="var(--hue)" />{pack}<path className="beat" d="M136 40c-7-9-20-1-12 9l12 12 12-12c8-10-5-18-12-9z" fill="var(--red)" /></>
      : <>{pack}<path d="M154 121h156v31H154z" fill="#f3ead8" /><path d="M154 132h156v11H154z" fill="var(--hue)" /><Web x={310} y={121} />
        <ellipse cx="362" cy="150" rx="30" ry="5" fill="var(--paper)" />{[346, 363, 380].map((x, i) => <g key={x} className={i ? "eaten" : undefined} style={at(i * 2)}>{line(`M${x} 131l-4-9M${x} 131l5-10`, "#5f9b52", 3)}<circle cx={x} cy="139" r="9.5" fill="#a1265a" />{line(`M${x - 4} 137q4-4 8 0`, "#d56a96", 1.8)}</g>)}
        <g className="late dizzy">{[[44, 26], [76, 14], [108, 26]].map(([x, y]) => <path key={x} d={`M${x} ${y - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`} fill={COIN} />)}</g></>}
  </>;
}

/** The call. First it rings and he asks; then she hangs up, or she tells him, and her money goes the same way. */
function Call({ good, step }: { good: boolean; step: number }) {
  const over = step > 0 && good, lost = step > 0 && !good;
  return <>
    <Listener of="grandmother" mood={step === 0 ? "listening" : good ? "glad" : "puzzled"} x="2" y="20" width="148" height="148" />
    <g className={step ? undefined : "rings"}><rect x="300" y="6" width="82" height="146" rx="13" fill="#1f2a31" /><rect x="306" y="15" width="70" height="126" rx="7" fill={over ? "#2b363d" : "#48697b"} />
      {over ? <g className="thud"><circle cx="341" cy="76" r="23" fill="#c2332c" /><path d="M326 80c8-9 22-9 30 0l-4 6-7-3v-4h-8v4l-7 3z" fill={WHITE} /></g> : <>
        <path d="M317 86c0-15 10-21 24-21s24 6 24 21z" fill={INK} /><circle cx="341" cy="50" r="15" fill="#d9a77d" /><path d="M322 44h38l-5-4c0-12-28-12-28 0z" fill={INK} /><path d="M329 48h10v5h-10zM343 48h10v5h-10zM338 49.500h6" fill="#111a1f" stroke="#111a1f" />{line("M335 60q6-4 12-1", INK, 2)}
        <circle cx="323" cy="118" r="11" fill="#c2332c" /><circle className="ring" cx="359" cy="118" r="11" fill="#1f9a63" />{line("M317.5 120q5.5-5 11 0", WHITE, 3.2)}{line("M354.5 115q0 8 8 8", WHITE, 3.2)}</>}</g>
    {!over && <g className="pop" style={{ "--from": "300px 60px" } as CSSProperties}><path d="M180 8h88a13 13 0 0 1 13 13v16l17 7-17 6v9a13 13 0 0 1-13 13h-88a13 13 0 0 1-13-13V21a13 13 0 0 1 13-13z" fill="var(--paper)" />
      <path d="M224 13l19 9h-38zM208 24h32v2.500h-32zM210 28h4v9h-4zM218 28h4v9h-4zM226 28h4v9h-4zM234 28h4v9h-4zM206 38h36v3h-36z" fill="var(--ink)" />
      {[0, 1, 2, 3].map((i) => <g key={i}><rect x={184 + i * 21} y="46" width="17" height="19" rx="4" fill="color-mix(in srgb, var(--red) 16%, var(--paper))" stroke="var(--red)" strokeWidth="1.5" />{lost && <circle className="told" style={at(i)} cx={192.5 + i * 21} cy="55.5" r="4" fill="var(--red)" />}</g>)}</g>}
    <g className={lost ? "empties" : undefined}><path d="M212 116c-16 10-19 34-6 36h44c13-2 10-26-6-36z" fill="var(--hue)" /><path d="M208 108l20 7 20-7-5 10h-30z" fill="var(--hue)" />{line("M212 117h32", COIN, 3.5)}<Coin x={228} y={135} r={9} /></g>
    {lost && [0, 1, 2].map((i) => <g key={i} className="stolen" style={at(i)}><Coin x={322 + i * 19} y={102} r={7} /></g>)}
    {over && <g className="pop" style={{ "--from": "272px 120px" } as CSSProperties}><path d="M272 84l19 7v14c0 14-8 22-19 27-11-5-19-13-19-27V91z" fill="var(--easy)" />{line("M263 107l7 7 12-14", "var(--card)", 4.5)}</g>}
  </>;
}

/** The first months of a policy, in which it pays nothing: she waits at a counter, or she keeps some money aside until the umbrella opens. */
function Policy({ good }: { good: boolean }) {
  return good ? <>
    {line("M158 14q116 8 236 0", GREY, 1.6)}{[0, 1, 2, 3].map((i) => { const x = 166 + i * 57, y = 14; return <g key={i} className="day" style={at(i * 1.5)}><rect x={x} y={y} width="48" height="46" rx="6" fill={i < 3 ? "var(--off)" : "var(--paper)"} />{i < 3 ? <><g opacity=".45"><Coin x={x + 24} y={y + 23} r={11} /></g>{line(`M${x + 11} ${y + 36}l26-26`, "var(--red)", 3.2)}</> : <><path d={`M${x + 8} ${y + 24}c2-20 30-20 32 0q-5-4-8 0-4-4-8 0-4-4-8 0-3-4-8 0z`} fill="var(--hue)" />{line(`M${x + 24} ${y + 23}v12q0 5 5 4`, "var(--hue)", 2.6)}</>}</g>; })}
    <Listener of="customer" mood="glad" x="2" y="20" width="148" height="148" />
    <path d="M226 84h64v8q12 6 12 18v32a10 10 0 0 1-10 10h-68a10 10 0 0 1-10-10v-32q0-12 12-18z" fill="color-mix(in srgb, var(--sky) 45%, var(--paper))" />
    {[[230, 141], [249, 142], [268, 141], [287, 142], [239, 127], [258, 127], [277, 127], [249, 113], [268, 113]].map(([x, y], i) => <g key={`${x} ${y}`} className="drops" style={at(i)}><Coin x={x} y={y} r={9} /></g>)}
    {line("M226 84h64v8q12 6 12 18v32a10 10 0 0 1-10 10h-68a10 10 0 0 1-10-10v-32q0-12 12-18z", GREY, 2.4)}<rect x="222" y="76" width="72" height="9" rx="4" fill={GREY} />
  </> : <>
    <rect x="262" y="18" width="128" height="134" rx="6" fill="color-mix(in srgb, var(--hue) 45%, var(--card))" /><rect x="272" y="46" width="108" height="66" rx="4" fill="var(--paper)" />{line("M272 57h108M272 68h108M272 79h108M272 90h108M272 101h108", GREY, 1.8)}<path d="M262 114h128v10H262z" fill="var(--paper)" />
    <rect x="306" y="23" width="40" height="19" rx="5" fill="var(--paper)" /><Coin x={326} y={32.5} r={7} />{line("M315 40l22-15", "var(--red)", 3)}
    <circle cx="212" cy="40" r="28" fill="var(--paper)" stroke="var(--hue)" strokeWidth="4" />{line("M212 17v3M235 40h-3M212 63v-3M189 40h3", GREY, 2.4)}<g className="hour">{line("M212 40l9 9", HAND, 4)}</g><g className="minute">{line("M212 40V23", HAND, 3)}</g><circle cx="212" cy="40" r="3" fill={HAND} />
    <Listener of="customer" mood="puzzled" x="2" y="20" width="148" height="148" />
    <g className="grows">{line("M206 136V92", "#5f9b52", 3.5)}<path d="M206 122c-17 0-22-9-22-14 13-1 22 5 22 14zM206 112c17 0 22-9 22-14-13-1-22 5-22 14zM206 102c-15 0-18-8-18-13 11 0 18 5 18 13zM206 94c11-1 14-8 14-12-9 0-14 5-14 12z" fill="#6bab5c" /></g><path d="M190 132h32l-4 20h-24z" fill="#b5654a" /><Web x={262} y={20} />
  </>;
}

/** What she does with it. A drawing for the eyes only: all it shows is said in words beside it. Where nothing may move, it shows how it ends. */
export function Stage({ who, told, good, step = 1 }: { who: Hearer; told?: boolean; good: boolean; step?: number }) {
  return <svg className="stage-of" viewBox="0 0 400 180" aria-hidden="true">
    <g key={told ? "told" : `${good}`} className={told ? undefined : "opens"}><rect width="400" height="180" fill="var(--wall)" /><path d="M0 128h400v52H0z" fill="var(--floor)" />
      {told ? <Told who={who} /> : who === "patient" ? <Tablets good={good} /> : who === "grandmother" ? <Call good={good} step={step} /> : <Policy good={good} />}
      <path d="M0 151h400v29H0z" fill="var(--wood)" /><path d="M0 151h400v5H0z" fill="#fff" opacity=".22" /></g></svg>;
}

const RINGS_MS = 1800;
/** How a real lesson ends: the same scene as on the first page, decided by whether its main point came across. Nothing for a lesson without a scene. */
export function Ending({ lesson, points }: { lesson: string; points: readonly boolean[] }) {
  const { t } = useSettings(), round = ROUNDS.find((r) => r.lesson.id === lesson), [step, setStep] = useState(0);
  useEffect(() => { const timer = setTimeout(() => setStep(1), RINGS_MS); return () => clearTimeout(timer); }, []);
  if (!round) return null;
  const good = points[round.lesson.point];
  return <figure className="cinema"><Stage who={round.who} good={good} step={round.caller ? step : 1} /><figcaption><small>{t("What happens next")}</small><b>{t(good ? round.does : round.fails)}</b></figcaption></figure>;
}
