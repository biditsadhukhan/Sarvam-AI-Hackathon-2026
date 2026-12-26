import { count, type Word } from "@/lib/mirror/read";
import type { Origin } from "@/lib/mirror/loans";
import { M } from "../Strokes";
import { morph } from "./morph";
import { blend, clamp, css, mix, smooth } from "./scene";

export type VerseLabels = { from: Record<Origin, string>; share: string };
export type Verse = { height: number; length: number; /** When the hard words light up, and when the last one has turned. */ lit: number; turned: number; draw: (pen: CanvasRenderingContext2D, t: number) => void };

/**
 * The landing page's sentence, as a function of time. It writes itself, its borrowed words light up with where they came from,
 * and one after another they turn into native ones where they stand. `to` is the native form that fits the sentence.
 */
export function verse(words: (Word & { to?: string })[], labels: VerseLabels, family: string, width: number, sharp: number): Verse {
  // Every language gets the same height, so the button under the sentence stays where it is. A long sentence is set smaller.
  for (let size = Math.round(Math.min(58, Math.max(27, width * .085))); ; size -= 1) {
    const out = set(words, labels, family, width, sharp, size);
    if (out.height <= ROOM(width) || size <= 18) return out;
  }
}
const ROOM = (width: number) => (width > 700 ? 300 : 265);

function set(words: (Word & { to?: string })[], labels: VerseLabels, family: string, width: number, sharp: number, size: number): Verse {
  const small = size > 36 ? 18 : 14, lead = size * 1.42 + small * 1.5, gap = size * .3;
  const pen = document.createElement("canvas").getContext("2d")!;
  const font = (px: number) => `${px}px ${family}`;
  const wide = (text: string, px: number) => { pen.font = font(px); return pen.measureText(text).width; };

  const turning = words.flatMap((w, i) => (w.to ? [i] : []));
  const cast = words.map((w) => {
    const from = w.kind === "loan" ? labels.from[w.from ?? "en"] : "";
    return { ...w, from, before: wide(w.text, size), after: w.to ? wide(w.to, size) : 0, label: wide(from, small), was: w.to ? wide(w.text, small) : 0 };
  });
  // What stands under a word may reach below the next one, unless that one has a line of its own there.
  cast.forEach((w, i) => { if (cast[i + 1]?.from) { w.before = Math.max(w.before, w.label); if (w.to) w.after = Math.max(w.after, w.was); } });
  // Lines are broken for the wider of the two words, so that no word changes its line halfway.
  const lines: number[][] = [[]];
  let used = 0;
  cast.forEach((w, i) => {
    const room = Math.max(w.before, w.after);
    if (used && used + Math.max(room, w.label, w.was) > width) { lines.push([]); used = 0; }
    lines.at(-1)!.push(i); used += room + gap;
  });
  const made = new Map<number, ReturnType<typeof morph>>();
  const turn = (i: number) => made.get(i) ?? made.set(i, morph(words[i].text, words[i].to!, font, [size * sharp, size * sharp])).get(i)!;

  const each = Math.min(.14, 2 / words.length), lit = .3 + each * words.length + .5, BEAT = 1.15, changing = lit + 1.5;
  const length = changing + turning.length * BEAT + .6;
  const top = size * 1.15, barY = lines.length * lead + small * 1.6, height = Math.ceil(barY + small * 2.6);
  const sum = count(words), all = sum.native + sum.loans;

  function draw(pen: CanvasRenderingContext2D, t: number) {
    pen.clearRect(0, 0, width, height);
    pen.textBaseline = "alphabetic"; pen.textAlign = "left"; pen.lineCap = "round";
    const turned = (i: number) => { const n = turning.indexOf(i); return n < 0 ? 0 : smooth((t - changing - n * BEAT) / .8); };
    lines.forEach((line, row) => {
      let x = 0;
      const y = top + row * lead;
      for (const i of line) {
        const w = cast[i], k = turned(i), room = mix(w.before, w.after, k), shown = clamp((t - .3 - i * each) / .6);
        if (shown > 0) {
          const glow = w.kind === "loan" ? smooth((t - lit) / .7) : 0, tint = blend(M.white, M.gold, glow);
          if (k > 0 && k < 1) {
            const mid = x + mix(wide(w.text, size), wide(w.to!, size), k) / 2;
            pen.save(); pen.scale(1 / sharp, 1 / sharp); turn(i)(pen, mid * sharp, y * sharp, k, blend(M.gold, M.yellow, k)); pen.restore();
          } else {
            pen.save(); pen.font = font(size);
            const text = k === 1 ? w.to! : w.text;
            if (shown < 1) { pen.beginPath(); pen.rect(x - 4, y - size * 1.3, (w.before + 8) * smooth(shown / .8), size * 2); pen.clip(); }
            pen.fillStyle = k === 1 ? M.yellow : css(tint);
            pen.fillText(text, x, y); pen.restore();
          }
          if (glow > 0) { // under it: where it came from, and then the word that was said
            pen.font = font(small); pen.globalAlpha = glow * (1 - k); pen.fillStyle = M.grey; pen.fillText(w.from, x, y + size * .42 + small);
            pen.globalAlpha = k; pen.fillStyle = M.gold; if (k > 0) pen.fillText(w.text, x, y + size * .42 + small);
            pen.globalAlpha = 1;
          }
        }
        x += room + gap;
      }
    });
    // How much of the sentence is native, as one line. The borrowed part turns with its words.
    const grown = smooth((t - lit) / 1.2);
    if (grown > 0) {
      const long = Math.min(width, 640), cut = (long * sum.native) / all, now = long * grown, part = (long - cut) / sum.loans;
      const stroke = (a: number, b: number, color: string) => { if (b - a < 1) return; pen.beginPath(); pen.moveTo(a + 2, barY); pen.lineTo(b - 2, barY); pen.strokeStyle = color; pen.lineWidth = 4; pen.stroke(); };
      stroke(0, Math.min(cut, now), M.blue);
      for (let n = 0; n < sum.loans; n++) stroke(cut + n * part, Math.min(cut + (n + 1) * part, now), css(blend(M.gold, M.yellow, n < turning.length ? turned(turning[n]) : 0)));
      pen.globalAlpha = grown; pen.font = font(small + 2); pen.fillStyle = M.blue; pen.fillText(labels.share, 0, barY + small * 1.8); pen.globalAlpha = 1;
    }
  }
  return { height, length, lit, turned: changing + turning.length * BEAT, draw };
}
