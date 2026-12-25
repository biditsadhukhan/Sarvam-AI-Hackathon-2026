import { count, excerpt, loans, stem, type Word } from "@/lib/mirror/read";
import type { Origin } from "@/lib/mirror/loans";
import { M } from "../Strokes";
import { morph } from "./morph";

/** The clip is upright, like a phone story. Everything is placed on this grid, whatever size it is shown at. */
export const W = 720, H = 1280;
const SIDE = 56, SHOWN = 5; // words that get a change of their own

export type Labels = { title: string; app: string; native: string; loans: string; from: Record<Origin, string>; percent: string; many: string; say: (n: number) => string; roman: boolean };
export type Scene = { length: number; draw: (pen: CanvasRenderingContext2D, t: number) => void };

type Spot = { x: number; y: number; size: number };
type Actor = { word: Word; text: string; start: Spot; home: Spot | null; color: string };

export const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** Manim's `smooth`: slow, fast, slow. */
export const smooth = (x: number) => { const t = clamp(x); return t * t * t * (t * (6 * t - 15) + 10); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
export const blend = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return x.map((v, i) => Math.round(mix(v, y[i], t))) as [number, number, number]; };
export const css = (c: [number, number, number]) => `rgb(${c.join()})`;
const COLORS = { native: M.blue, loan: M.gold, unsure: M.grey, skip: M.grey };

/** Lays words out in centred lines inside a box, at the largest size that fits. */
function flow(pen: CanvasRenderingContext2D, font: (px: number) => string, texts: string[], top: number, height: number, max: number): Spot[] {
  for (let size = max; ; size -= 2) {
    pen.font = font(size);
    const gap = size * .32, lead = size * 1.5, lines: { i: number; w: number }[][] = [[]];
    let used = 0, wide = false;
    texts.forEach((t, i) => {
      const w = pen.measureText(t).width;
      if (w > W - 2 * SIDE) wide = true;
      if (used && used + w > W - 2 * SIDE) { lines.push([]); used = 0; }
      lines.at(-1)!.push({ i, w }); used += w + gap;
    });
    if (size > 18 && (wide || lines.length * lead > height)) continue;
    const spots: Spot[] = [], first = top + (height - lines.length * lead) / 2 + lead * .7;
    lines.forEach((line, n) => {
      let x = (W - line.reduce((a, l) => a + l.w + gap, -gap)) / 2;
      for (const { i, w } of line) { spots[i] = { x: x + w / 2, y: first + n * lead, size }; x += w + gap; }
    });
    return spots;
  }
}

/** The page's own fonts, loaded for every script in the text. */
export async function family(text: string) {
  const faces = getComputedStyle(document.body).fontFamily;
  // One face at a time: a stand-in that this device does not have fails, and asking for all at once would then give up on the rest.
  await Promise.allSettled(faces.split(",").flatMap((f) => [document.fonts.load(`40px ${f}`, text), document.fonts.load(`italic 40px ${f}`, text)]));
  return faces;
}
export const fonts = (words: Word[], labels: Labels) =>
  family(words.map((w) => w.text + (w.swap ? w.swap.text + w.swap.roman : "")).join(" ") + Object.values(labels).join(" ") + Object.values(labels.from).join(" ") + labels.say(1234567890));

/** The whole animation as a function of time, so the screen and the saved clip show the same thing. */
export function build(all: Word[], labels: Labels, family: string): Scene {
  const pen = document.createElement("canvas").getContext("2d")!;
  const font = (px: number, style = "") => `${style} ${px}px ${family}`;
  const plain = (px: number) => font(px);
  const words = excerpt(all), sum = count(all);
  const pairs = loans(words).filter((w) => w.swap).slice(0, SHOWN);

  // Where every word stands: in the sentence, then among its own kind.
  const start = flow(pen, plain, words.map((w) => w.text), 220, 800, 62);
  const group = (kind: Word["kind"], top: number, height: number, max: number) => {
    const mine = words.flatMap((w, i) => (w.kind === kind ? [i] : []));
    const spots = flow(pen, plain, mine.map((i) => words[i].text), top, height, max);
    return new Map(mine.map((i, n) => [i, spots[n]]));
  };
  const homes = new Map([...group("native", 220, 370, 50), ...group("loan", 820, 280, 58)]);
  const cast: Actor[] = words.map((word, i) => ({ word, text: word.text, start: start[i], home: homes.get(i) ?? null, color: COLORS[word.kind] }));
  // One actor for each change: the first time its borrowed word was said.
  const changes = pairs.map((p) => {
    const actor = cast.find((a) => a.word.kind === "loan" && stem(a.text).toLowerCase() === p.said.toLowerCase())!;
    const fit = (text: string, max: number) => { pen.font = plain(100); return Math.min(max, Math.floor((100 * (W - 2 * SIDE - 24)) / pen.measureText(text).width)); };
    const sizes: [number, number] = [fit(p.said, 124), fit(p.swap!.text, 136)];
    return { ...p, swap: p.swap!, actor, sizes, turn: morph(p.said, p.swap!.text, plain, sizes) };
  });

  // The beats, in seconds.
  const each = Math.min(.16, 4.2 / words.length);
  const colored = .4 + each * words.length + .7, parted = colored + 1.5, counted = parted + 1.5;
  const changing = counted + 2.2, BEAT = 2.5, ending = changing + changes.length * BEAT, length = ending + 4.2;

  const line = (pen: CanvasRenderingContext2D, d: [number, number][], color: string, width: number, t: number) => { // draws itself
    if (t <= 0) return;
    const long = d.slice(1).map(([x, y], i) => Math.hypot(x - d[i][0], y - d[i][1])), total = long.reduce((a, b) => a + b, 0);
    let left = total * smooth(t);
    pen.beginPath(); pen.moveTo(...d[0]);
    long.forEach((l, i) => { const k = clamp(left / l); if (left > 0) pen.lineTo(mix(d[i][0], d[i + 1][0], k), mix(d[i][1], d[i + 1][1], k)); left -= l; });
    pen.strokeStyle = color; pen.lineWidth = width; pen.lineCap = pen.lineJoin = "round"; pen.stroke();
  };
  /** Manim's Write: the outline runs in from the left, then the letters fill. */
  const write = (pen: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, t: number, style = "", align: "center" | "left" | "right" = "center") => {
    if (t <= 0) return;
    pen.save();
    pen.font = font(size, style); pen.textAlign = "left";
    const w = pen.measureText(text).width, left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    if (t < 1) { pen.beginPath(); pen.rect(left - 6, y - size * 1.4, (w + 12) * smooth(t / .7), size * 2.2); pen.clip(); }
    const fill = clamp((t - .5) / .5);
    pen.fillStyle = color;
    if (fill < 1) { pen.strokeStyle = color; pen.lineWidth = Math.max(1, size / 40); pen.globalAlpha *= 1 - fill * .999; pen.strokeText(text, left, y); pen.globalAlpha /= 1 - fill * .999; }
    pen.globalAlpha *= fill; pen.fillText(text, left, y);
    pen.restore();
  };
  const bar = (pen: CanvasRenderingContext2D, y: number, t: number) => { // native and English shares of one line
    const total = sum.native + sum.loans;
    if (t <= 0 || !total) return;
    const cut = SIDE + ((W - 2 * SIDE) * sum.native) / total;
    const now = mix(SIDE, W - SIDE, smooth(t));
    for (const [from, to, color] of [[SIDE, cut, M.blue], [cut, W - SIDE, M.gold]] as const) {
      const end = Math.min(to, now);
      if (end - from < 3) continue;
      pen.globalAlpha = .4; pen.fillStyle = color; pen.fillRect(from, y, end - from, 26);
      pen.globalAlpha = 1; pen.strokeStyle = color; pen.lineWidth = 3; pen.strokeRect(from + 1.5, y, end - from - 3, 26);
    }
  };

  function draw(pen: CanvasRenderingContext2D, t: number) {
    pen.save();
    pen.globalAlpha = 1; pen.fillStyle = "#000"; pen.fillRect(0, 0, W, H);
    pen.textBaseline = "alphabetic";
    write(pen, labels.title, W / 2, 130, 40, M.white, t / .9);

    write(pen, labels.app, W / 2, 1220, 30, M.grey, t / .9);

    const parting = smooth((t - parted) / 1.2);
    const solo = smooth((t - changing) / .6) , over = smooth((t - ending) / .6);
    const now = Math.min(changes.length - 1, Math.floor((t - changing) / BEAT));

    // The words, from the sentence to their own side.
    const stay = 1 - (changes.length ? solo : over);
    if (stay > 0) cast.forEach((a, i) => {
      const home = a.home ?? { ...a.start, size: a.start.size };
      const x = mix(a.start.x, home.x, parting), y = mix(a.start.y, home.y, parting), size = mix(a.start.size, home.size, parting);
      const alpha = (a.home ? 1 : 1 - parting) * stay;
      if (alpha <= 0 || (a === changes[0]?.actor && t >= changing)) return;
      const shade = smooth((t - colored - (i / words.length) * .5) / .5);
      pen.globalAlpha = alpha;
      write(pen, a.text, x, y, size, css(blend(M.white, a.color, shade)), (t - .4 - i * each) / .6);
      if (a.word.kind === "unsure" && shade > 0) {
        pen.font = plain(size); const w = pen.measureText(a.text).width;
        pen.globalAlpha = alpha * shade; pen.setLineDash([4, 7]);
        line(pen, [[x - w / 2, y + size * .3], [x + w / 2, y + size * .3]], M.grey, 2, 1); pen.setLineDash([]);
      }
      pen.globalAlpha = 1;
    });
    if (t > parted && stay > 0) {
      pen.globalAlpha = stay;
      write(pen, `${labels.native}  ${labels.say(sum.native)}`, W / 2, 206, 36, M.blue, (t - parted - .8) / .8);
      write(pen, `${labels.loans}  ${labels.say(sum.loans)}`, W / 2, 796, 36, M.gold, (t - parted - .8) / .8);
      pen.globalAlpha = 1;
      if (sum.percent !== null) {
        const k = smooth((t - counted) / 1.2);
        pen.globalAlpha = stay;
        write(pen, `${labels.say(Math.round(sum.percent * k))}%`, W / 2, 688, 84, M.white, (t - counted) / .3);
        pen.globalAlpha = 1;
      }
      pen.save(); if (stay < 1) pen.translate((stay - 1) * W, 0);
      bar(pen, 718, (t - counted) / 1.2); pen.restore();
    }

    // Each borrowed word in turn becomes the native one.
    if (now >= 0 && t < ending + .6) {
      const c = changes[now], s = t - changing - now * BEAT, last = now === changes.length - 1;
      const out = last ? over : smooth((s - (BEAT - .4)) / .4);
      const turn = smooth((s - .75) / .9), y = 640;
      const from = now === 0 ? (c.actor.home ?? c.actor.start) : { x: W / 2, y: y + 90, size: c.sizes[0] * .7 };
      const come = smooth(s / .6);
      pen.globalAlpha = (now === 0 ? 1 : come) * (1 - out);
      if (turn <= 0) {
        pen.font = plain(mix(from.size, c.sizes[0], come)); pen.textAlign = "center"; pen.fillStyle = M.gold;
        pen.fillText(c.said, mix(from.x, W / 2, come), mix(from.y, y, come));
      } else c.turn(pen, W / 2, y, turn, blend(M.gold, M.yellow, turn));
      const lit = pen.globalAlpha;
      if (s > 1.2) write(pen, c.swap.roman, W / 2, y + 120, 40, M.white, (s - 1.2) / .5, "italic");
      if (s > .3) { pen.globalAlpha = lit * .9; write(pen, c.said, W / 2, y - 250, 40, M.gold, (s - .6) / .5); write(pen, labels.from[c.from], W / 2, y - 206, 28, M.grey, (s - .6) / .5); pen.globalAlpha = lit; }
      if (s > .7) line(pen, [[W / 2, y - 180], [W / 2, y - 140], [W / 2 - 10, y - 152], [W / 2, y - 140], [W / 2 + 10, y - 152]], M.white, 3, (s - .7) / .5);
      pen.globalAlpha = 1;
      changes.forEach((_, i) => { pen.beginPath(); pen.arc(W / 2 + (i - (changes.length - 1) / 2) * 34, 1130, 6, 0, 7); pen.strokeStyle = pen.fillStyle = i <= now ? M.yellow : M.grey; pen.lineWidth = 2; pen.globalAlpha = 1 - over; if (i <= now) pen.fill(); else pen.stroke(); });
      pen.globalAlpha = 1;
    }

    // What to remember.
    if (t > ending) {
      const e = t - ending - .3, tall = 86, top = changes.length ? 660 : 780;
      pen.translate(0, changes.length ? (SHOWN - changes.length) * tall * .4 : 0); // fewer lines sit lower
      const big = sum.percent !== null ? `${labels.say(sum.percent)}%` : labels.many;
      pen.font = plain(200);
      write(pen, big, W / 2, changes.length ? 400 : 560, Math.min(sum.percent !== null ? 200 : 76, (200 * (W - 2 * SIDE)) / pen.measureText(big).width), M.yellow, e / .9);
      if (sum.percent !== null) write(pen, labels.percent, W / 2, changes.length ? 480 : 640, 40, M.white, (e - .4) / .8);
      bar(pen, changes.length ? 530 : 700, (e - .5) / 1);
      changes.forEach((c, i) => {
        const y = top + i * tall, k = (e - .8 - i * .25) / .6;
        const fit = (text: string, max: number, room: number, style = "") => { pen.font = font(max, style); return Math.min(max, (max * room) / pen.measureText(text).width); };
        write(pen, c.said, 300, y, fit(c.said, 44, 244), M.gold, k, "", "right");
        line(pen, [[322, y - 13], [378, y - 13], [368, y - 21], [378, y - 13], [368, y - 5]], M.white, 2.5, k);
        const word = labels.roman ? c.swap.roman : c.swap.text;
        write(pen, word, 400, y, fit(word, 48, 264, labels.roman ? "italic" : ""), M.yellow, k - .3, labels.roman ? "italic" : "", "left");
      });
    }
    pen.restore();
  }
  return { length, draw };
}
