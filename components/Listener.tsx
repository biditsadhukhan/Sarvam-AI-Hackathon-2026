"use client";
import { useEffect, useRef, type SVGProps } from "react";
import type { Person } from "./places";

export type Mood = "listening" | "puzzled" | "glad";
/** A filled shape, or a line when it has a width. "hue" is the person's own colour. */
type Shape = [d: string, color: string, width?: number];
const HAIR = "var(--hair)", SILVER = "#d3d7dc", WHITE = "#ffffff", INK = "#3a2a2a", HUE = "var(--hue)";
const SHOULDERS = "M28 160c0-32 18-48 52-48s52 16 52 48z";

/** What tells the six apart. The head is about 60 wide around 80, 66. `back` lies behind the head and `front` on top of it. */
const LOOKS: Record<Person, { skin: string; back?: Shape[]; body: Shape[]; front: Shape[]; glasses?: true }> = {
  patient: { skin: "#c98a5e", back: [["M46 74c-4-32 10-48 34-48s38 16 34 48c-2 10-10 14-16 14H62c-6 0-14-4-16-14z", HAIR]], body: [["M24 160c1-34 20-49 56-49s55 15 56 49z", "color-mix(in srgb, var(--hue) 70%, #000)"], ["M64 112c4 16 28 16 32 0z", "#c98a5e"], ["M46 116c14 12 40 26 58 44h32c-1-30-18-46-38-49-8 8-28 10-36 0z", HUE], ["M50 113c16 14 44 28 62 47", "#f0b323", 4]],
    front: [["M50 62c1-19 13-31 30-31s29 12 30 31c-14-2-25-10-30-21-5 11-16 19-30 21z", HAIR], ["M77.4 51.5a2.6 2.6 0 1 1 5.2 0 2.6 2.6 0 0 1-5.2 0z", "#c2332c"]] },
  customer: { skin: "#e0a878", back: [["M88 26a13 12 0 1 1 26 0 13 12 0 0 1-26 0z", HAIR], ["M47 66c-3-26 11-40 33-40s36 14 33 40c-2 8-6 12-10 12H57c-4 0-8-4-10-12z", HAIR]], body: [[SHOULDERS, HUE], ["M64 112l16 22 16-22z", "#e0a878"], ["M62 112l18 25 18-25", WHITE, 4]],
    front: [["M49 64c-1-21 12-33 31-33 18 0 32 11 31 33-8-3-13-9-15-16-14 8-34 6-47 16z", HAIR], ["M50.5 80a2.6 2.6 0 1 1 5.2 0 2.6 2.6 0 0 1-5.2 0zM104.3 80a2.6 2.6 0 1 1 5.2 0 2.6 2.6 0 0 1-5.2 0z", "#f0b323"]] },
  grandmother: { skin: "#d49a6c", back: [["M66 24a14 12 0 1 1 28 0 14 12 0 0 1-28 0z", SILVER], ["M47 70c-3-28 12-42 33-42s36 14 33 42c-4 14-62 14-66 0z", SILVER]],
    body: [["M24 160c1-34 20-49 56-49s55 15 56 49z", WHITE], ["M46 116c14 12 40 26 58 44h32c-1-30-18-46-38-49-8 8-28 10-36 0z", HUE], ["M50 113c16 14 44 28 62 47", "#f0b323", 4]],
    front: [["M52 58c4-18 13-26 28-26s24 8 28 26c-12-3-22-9-28-19-6 10-16 16-28 19z", SILVER], ["M77 48a3 3 0 1 1 6 0 3 3 0 0 1-6 0z", "#c2332c"]], glasses: true },
  child: { skin: "#d99e70", body: [["M38 160c0-30 14-44 42-44s42 14 42 44z", "#f0b323"], ["M58 160v-22h44v22z", HUE], ["M60 140V118M100 140V118", HUE, 7]],
    front: [["M49 62c-3-22 12-33 31-33s34 11 31 33c-6-10-14-16-31-16s-25 6-31 16z", HAIR], ["M78 32c-3-10 3-17 13-18-4 6-4 12-3 18z", HAIR]] },
  news: { skin: "#b97b52", back: [["M44 92c-6-42 8-64 36-64s42 22 36 64c-8 8-20 8-26 4H70c-6 4-18 4-26-4z", HAIR]], body: [[SHOULDERS, HUE], ["M66 112c4 12 24 12 28 0z", "#b97b52"]],
    front: [["M50 60c0-18 12-28 30-28s30 10 30 28c-14 0-24-5-30-13-6 8-16 13-30 13z", HAIR], ["M44 62c-2-26 13-42 36-42s38 16 36 42", "#6b7d87", 5], ["M38 58h9q3 0 3 3v16q0 3-3 3h-4q-7-2-7-11 0-8 2-11zM122 58h-9q-3 0-3 3v16q0 3 3 3h4q7-2 7-11 0-8-2-11z", HUE]] },
  me: { skin: "#d59565", back: [["M46 84c-6-36 8-56 34-56s40 20 34 56c-2 10-10 14-14 12H60c-4 2-12-2-14-12z", HAIR]], body: [[SHOULDERS, HUE], ["M64 112c3 13 29 13 32 0z", "#d59565"]],
    front: [["M49 66c-2-22 11-35 32-35 19 0 32 13 30 35-6-4-9-10-10-16-14 1-24-2-32-8-3 10-10 19-20 24z", HAIR]] },
};
const FACES: Record<Mood, Shape[]> = {
  listening: [["M62 57q6-4 12 0M86 57q6-4 12 0", INK, 2.6], ["M73 84q7 4 14 0", INK, 2.8]],
  puzzled: [["M61 58l13-4M86 52q7-5 13 1", INK, 2.6], ["M71 87q5-5 9-1t9-1", INK, 2.8], ["M126 24c0-9 15-10 15 1 0 8-8 8-8 15M133 48v1", "var(--hard)", 5]],
  glad: [["M61 56q7-6 13-1M86 55q6-5 13 1", INK, 2.6], ["M67 79h26c-1 9-6 14-13 14s-12-5-13-14z", "#8c2f2a"], ["M69 79h22l-1 4H70z", WHITE], ["M124 40l10-6M120 28l6-10M128 52h10", "#f0b323", 4]],
};
const shapes = (of: Shape[]) => of.map(([d, c, width]) => <path key={d} d={d} fill={width ? "none" : c} stroke={width ? c : "none"} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />);

/** Everyone on the page looks at the pointer, or at the place that was touched last. One listener on the window serves them all. */
const lookers = new Set<SVGSVGElement>();
let at = { x: 0, y: 0 }, frame = 0;
function look() {
  frame = 0;
  const seen = [...lookers].map((el) => [el, el.getBoundingClientRect()] as const).filter(([, r]) => r.width && r.bottom > 0 && r.top < innerHeight); // all is measured before anything is moved
  for (const [el, r] of seen) {
    const x = at.x - r.left - r.width / 2, y = at.y - r.top - r.height * .42, far = Math.hypot(x, y) || 1, much = Math.min(1, far / 140) / far;
    el.style.setProperty("--look-x", (x * much).toFixed(2)); el.style.setProperty("--look-y", (y * much).toFixed(2));
  }
}
const moved = (e: PointerEvent) => { at = { x: e.clientX, y: e.clientY }; frame ||= requestAnimationFrame(look); };
function useLook() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!lookers.size) for (const e of ["pointermove", "pointerdown"] as const) addEventListener(e, moved, { passive: true });
    lookers.add(el);
    return () => { lookers.delete(el); if (!lookers.size) for (const e of ["pointermove", "pointerdown"] as const) removeEventListener(e, moved); };
  }, []);
  return svg;
}

/** Whoever you are talking to. The face follows how much of it they got: it says nothing that the words beside it do not. `nods`: with the yes that is written beside it. The rest is its place inside a larger drawing. */
export function Listener({ of, mood, nods, ...place }: { of: Person; mood: Mood; nods?: boolean } & Pick<SVGProps<SVGSVGElement>, "x" | "y" | "width" | "height">) {
  const svg = useLook();
  return <svg ref={svg} {...place} className={`listener is-${mood}${nods ? " nods" : ""}`} viewBox="0 0 160 160" aria-hidden="true"><Figure key={of} of={of} mood={mood} /></svg>;
}
/** The same person as a small round portrait. */
export const Portrait = ({ of }: { of: Person }) => <svg className="portrait-icon" viewBox="0 0 160 160" aria-hidden="true">
  <circle cx="80" cy="80" r="80" fill="color-mix(in srgb, var(--hue) 20%, var(--card))" /><g transform="translate(4 12) scale(.95)"><Figure of={of} mood="listening" /></g></svg>;

function Figure({ of, mood }: { of: Person; mood: Mood }) {
  const { skin, back = [], body, front, glasses } = LOOKS[of];
  return <>
    <g className="head">{shapes(back)}</g>
    {shapes([["M68 88h24v26q-12 12-24 0z", skin]])}<path d="M68 96q12 8 24 0v8q-12 8-24 0z" fill="#000" opacity=".12" />
    {shapes(body)}
    <g className="head">
      {shapes([["M46 68a7 8 0 1 1 14 0 7 8 0 0 1-14 0zM100 68a7 8 0 1 1 14 0 7 8 0 0 1-14 0z", skin], ["M50 64a30 31 0 0 1 60 0c0 20-12 36-30 36S50 84 50 64z", skin]])}
      {shapes(front)}
      <g className="look"><g className="eyes" fill={INK}><circle cx="68" cy="67" r="3.2" /><circle cx="92" cy="67" r="3.2" /></g></g>
      {glasses && shapes([["M57 67a11 11 0 1 1 22 0 11 11 0 0 1-22 0zM81 67a11 11 0 1 1 22 0 11 11 0 0 1-22 0z", "#5b4636", 2.6]])}
      {(Object.keys(FACES) as Mood[]).map((m) => <g key={m} className="face" data-on={m === mood || undefined}>{shapes(FACES[m])}</g>)}
    </g></>;
}
