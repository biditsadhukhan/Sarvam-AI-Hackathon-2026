import type { CSSProperties } from "react";
import type { Person } from "./places";
import { M } from "./Strokes";

export type Mood = "listening" | "puzzled" | "glad";
type Line = [d: string, color?: "hue" | "soft"];

/** What tells the six apart, drawn around the same face. The head is a circle of 30 around 80, 66. */
const LOOKS: Record<Person, { head: Line[]; body: Line[]; glasses?: true }> = {
  patient: { head: [["M50 62c0-20 13-32 32-31 17 1 28 12 28 30-10-2-17-7-21-14-8 9-22 14-39 15z"]], body: [["M30 156c2-30 18-46 50-46s48 16 50 46"], ["M66 112l14 15 14-15"], ["M108 130v18M99 139h18", "hue"]] },
  customer: { head: [["M50 60c-1-18 11-30 30-30s31 12 30 30c-5-3-8-8-9-14-13 5-30 5-42 0-1 6-4 11-9 14z"]], body: [["M30 156c2-30 18-46 50-46s48 16 50 46"], ["M64 112l16 14 16-14M80 126l-6 8 6 20 6-20z"], ["M104 128h26v28h-26M110 137h14M110 145h14", "hue"]] },
  grandmother: { head: [["M51 58c2-17 13-26 29-26s27 9 29 26c-10-4-21-10-29-24-8 14-19 20-29 24z"], ["M68 24a12 10 0 1 1 24 0 12 10 0 0 1-24 0z"], ["M80 45v1", "hue"]], body: [["M26 156c3-32 20-46 54-46s51 14 54 46"], ["M60 113c12 12 34 24 46 43M46 119c14 10 32 22 40 37", "hue"]], glasses: true },
  child: { head: [["M80 36c-2-10 4-18 14-19M80 36c-4-7-10-10-17-9"], ["M53 54c6-12 16-18 27-18s21 6 27 18", "soft"]], body: [["M40 156c1-26 14-42 40-42s39 16 40 42"], ["M62 118v18h36v-18M62 136v20M98 136v20", "hue"]] },
  news: { head: [["M50 60c0-18 12-29 30-29s30 11 30 29c-14-1-24-6-30-14-6 8-16 13-30 14z"], ["M45 62c-2-26 13-42 35-42s37 16 35 42M40 60h10v18H40zM110 60h10v18h-10z", "hue"]], body: [["M30 156c2-30 18-46 50-46s48 16 50 46"], ["M68 112c4 7 20 7 24 0"]] },
  me: { head: [["M50 63c-1-20 12-33 31-33 18 0 30 13 29 33-4-4-6-9-6-14-14 1-26-2-34-8-4 9-10 17-20 22z"]], body: [["M30 156c2-30 18-46 50-46s48 16 50 46"], ["M64 112c2 12 30 12 32 0", "hue"]] },
};
const FACES: Record<Mood, Line[]> = {
  listening: [["M62 56q6-4 12 0M86 56q6-4 12 0", "soft"], ["M74 84h12"]],
  puzzled: [["M61 57l13-3M86 51q7-5 13 1"], ["M71 86q5-5 9-1t9-1"], ["M124 26c0-8 14-9 14 1 0 7-7 7-7 14M131 49v1", "hue"]],
  glad: [["M61 55q7-6 13-1M86 54q6-5 13 1"], ["M67 81q13 15 26 0"], ["M124 40l10-6M120 28l6-10M128 52h10", "hue"]],
};
const color = (c?: "hue" | "soft") => (c === "hue" ? "var(--hue)" : c === "soft" ? M.grey : "currentColor");
const lines = (of: Line[], first = 0) => of.map(([d, c], i) => <path key={d} className="stroke" d={d} pathLength={1} stroke={color(c)} style={{ "--at": .12 * (first + i) } as CSSProperties} />);

/** Whoever you are talking to, in a few lines. The face follows how much of it they got: it says nothing that the words beside it do not. */
export function Listener({ of, mood }: { of: Person; mood: Mood }) {
  const { head, body, glasses } = LOOKS[of];
  return <svg key={of} className={`listener is-${mood}`} viewBox="0 0 160 160" aria-hidden="true">
    {lines(body, 3)}
    <g className="head">
      {lines([["M50 66a30 30 0 0 1 60 0 30 32 0 0 1-60 0z"]])}{lines(head, 2)}
      {glasses && lines([["M57 66a10 10 0 1 1 20 0 10 10 0 0 1-20 0zM83 66a10 10 0 1 1 20 0 10 10 0 0 1-20 0zM77 65q3-3 6 0", "hue"]], 4)}
      <g className="eyes"><circle cx="68" cy="67" r="2.6" /><circle cx="92" cy="67" r="2.6" /></g>
      {(Object.keys(FACES) as Mood[]).map((m) => <g key={m} className="face" data-on={m === mood || undefined}>{FACES[m].map(([d, c]) => <path key={d} d={d} stroke={color(c)} />)}</g>)}
    </g>
  </svg>;
}
