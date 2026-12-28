"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { titleOf, type Plan } from "@/lib/code/graph";
import { useSettings } from "../useSettings";

type Arrow = { key: string; d: string; a: number; b: number; back: boolean };
/** The last part of a path is its name; what comes before says where it is. */
export const nameOf = (path: string) => path.split("/").at(-1)!;
/** A name to show among others: with its folder where two are called the same, or where the name alone says nothing. */
export const shortOf = (path: string, among: string[] = []) => (/^(?:index|route|page|layout|mod|main|__init__)\.\w+$/.test(nameOf(path)) || among.filter((x) => nameOf(x) === nameOf(path)).length > 1 ? path.split("/").slice(-2).join("/") : nameOf(path));
export const folderOf = (path: string) => path.split("/").slice(0, -1).join("/");

/**
 * The parts of a project, from the ones that start things at the top to the ones that everything rests on, with an arrow to what each one uses.
 * The boxes are laid out by the browser, so that they fit any screen and any script; the arrows are drawn between them afterwards.
 */
export function CodeMap({ name, plan, about, steps, at, onPick }: { /** The project's own. */ name: string; plan: Plan; about: string[]; /** The part each step of the walk happens in. */ steps: number[]; at: number | null; onPick: (part: number) => void }) {
  const { t, num, language } = useSettings(), box = useRef<HTMLDivElement>(null), [arrows, setArrows] = useState<Arrow[]>([]), [size, setSize] = useState([0, 0]);
  useLayoutEffect(() => {
    const el = box.current!;
    // All the arrows of a big project would hide it, so the busiest are drawn, and for the part in hand every one.
    const most = [...plan.flows].sort((a, b) => b[2] - a[2]).slice(0, plan.parts.length + 3);
    const draw = () => {
      const all = el.getBoundingClientRect(), place = (n: number) => { const r = el.querySelector(`[data-part="${n}"]`)!.getBoundingClientRect(); return { x: r.left - all.left, y: r.top - all.top, w: r.width, h: r.height }; };
      setSize([all.width, all.height]);
      setArrows(plan.flows.filter((f) => most.includes(f) || f[0] === at || f[1] === at).map(([a, b]) => {
        const A = place(a), B = place(b), down = B.y >= A.y + A.h - 4, back = !down, ax = A.x + A.w / 2, bx = B.x + B.w / 2;
        // Arrows leave and arrive a little apart, so that two do not lie on one another.
        const lean = Math.max(-1, Math.min(1, (bx - ax) / (all.width / 2 || 1))), x1 = ax + lean * A.w * .28, x2 = bx - lean * B.w * .28;
        if (down) { const y1 = A.y + A.h, y2 = B.y - 7, mid = Math.max(18, (y2 - y1) / 2); return { key: `${a}-${b}`, a, b, back, d: `M${x1} ${y1}C${x1} ${y1 + mid} ${x2} ${y2 - mid} ${x2} ${y2}` }; }
        if (Math.abs(A.y - B.y) < 8) { const right = bx > ax, sx = right ? A.x + A.w : A.x, ex = right ? B.x - 7 : B.x + B.w + 7, y = A.y + A.h * .5; return { key: `${a}-${b}`, a, b, back, d: `M${sx} ${y}C${(sx + ex) / 2} ${y} ${(sx + ex) / 2} ${B.y + B.h * .5} ${ex} ${B.y + B.h * .5}` }; }
        const x = Math.min(A.x, B.x) - 14; return { key: `${a}-${b}`, a, b, back, d: `M${A.x} ${A.y + A.h / 2}C${x} ${A.y + A.h / 2} ${x} ${B.y + B.h / 2} ${B.x - 7} ${B.y + B.h / 2}` };
      }));
    };
    draw();
    const eye = new ResizeObserver(draw); eye.observe(el);
    return () => eye.disconnect();
  }, [plan, about, at, language]);
  const near = (n: number) => at === null || n === at || plan.flows.some(([a, b]) => (a === at && b === n) || (b === at && a === n));
  return <div className="code-map" ref={box}>
    <svg className="arrows" viewBox={`0 0 ${size[0]} ${size[1]}`} width={size[0]} height={size[1]} aria-hidden="true"><defs>{["", "-on"].map((x) => <marker key={x} id={`tip${x}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1l8 4-8 4z" /></marker>)}</defs>
      {arrows.map((r) => { const on = at !== null && (r.a === at || r.b === at); return <path key={r.key} d={r.d} data-on={on || undefined} data-off={(at !== null && !on) || undefined} data-back={r.back || undefined} markerEnd={`url(#tip${on ? "-on" : ""})`} />; })}</svg>
    {plan.rows.map((row, i) => <div className="code-row" key={i}>{row.map((n) => { const part = plan.parts[n], order = steps.flatMap((s, k) => (s === n ? [k + 1] : [])); return <button key={n} data-part={n} aria-pressed={n === at} data-far={!near(n) || undefined} onClick={() => onPick(n)}>
      <b lang="en">{nameOf(titleOf(plan, n, name) ?? t("Other files"))}</b>{folderOf(part.name) && <small lang="en">{folderOf(part.name)}/</small>}
      {about[n] && <span className="does" lang={language}>{about[n]}</span>}
      <small className="order">{part.files.length > 1 ? t("{n} files", { n: num(part.files.length) }) : part.name !== plan.files[part.files[0]].path && t("1 file")}{order.map((k) => <i key={k}>{num(k)}</i>)}</small></button>; })}</div>)}
  </div>;
}
