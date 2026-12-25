import type { CSSProperties } from "react";

/* Manim's own colour names. Each picture is a list of outlines, drawn one after another and then tinted, like DrawBorderThenFill. */
export const M = { white: "#ffffff", grey: "#9a9a9a", blue: "#58c4dd", teal: "#5cd0b3", green: "#83c167", yellow: "#ffee58", gold: "#f0ac5f", red: "#fc6255", purple: "#b189c6" };
export type Stroke = [d: string, color: string, tint?: number];

export const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
export const oval = (x: number, y: number, a: number, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 1 ${2 * a} 0a${a} ${b} 0 1 1 ${-2 * a} 0z`;

const at = (i: number, n: number) => ({ "--at": (i / n).toFixed(2) }) as CSSProperties;
export const Strokes = ({ of }: { of: Stroke[] }) => <>{of.map(([d, color, tint], i) =>
  <path key={i} className="stroke" d={d} pathLength={1} stroke={color} fill={tint ? color : "none"} fillOpacity={tint ?? 0} style={at(i, of.length)} />)}</>;
