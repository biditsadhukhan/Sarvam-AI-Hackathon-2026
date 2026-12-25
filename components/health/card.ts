import type { Language } from "@/lib/game/languages";
import { facts } from "@/lib/health/lines";
import type { Medicine } from "@/lib/health/plan";

/** The plan as a picture to send on WhatsApp or print. */
export async function picture(medicines: Medicine[], title: string, language: Language, font: string): Promise<Blob> {
  const W = 1080, pad = 64, c = document.createElement("canvas"), pen = c.getContext("2d")!;
  const all = medicines.map((m) => ({ name: m.name, facts: facts(m, language) }));
  await document.fonts.ready;
  const wrap = (text: string, width: number) => text.split(" ").reduce<string[]>((lines, w) => {
    const last = lines.at(-1), next = last ? `${last} ${w}` : w;
    if (last !== undefined && pen.measureText(next).width <= width) lines[lines.length - 1] = next; else lines.push(w);
    return lines;
  }, []);
  /** Goes over it twice: once to learn the height, and once to draw. */
  const draw = (paint: boolean) => {
    let y = pad + 56;
    const put = (text: string, size: number, colour: string, x: number, step: number) => { pen.font = `${size}px ${font}`; for (const l of wrap(text, W - x - pad)) { if (paint) { pen.fillStyle = colour; pen.fillText(l, x, y); } y += step; } };
    put(title, 56, "#8a5a00", pad, 80);
    for (const m of all) {
      if (paint) { pen.fillStyle = "#d9cfb8"; pen.fillRect(pad, y - 34, W - 2 * pad, 2); }
      y += 34; put(m.name, 50, "#111", pad, 70);
      for (const f of m.facts) { if (paint) { pen.fillStyle = "#1c758a"; pen.beginPath(); pen.arc(pad + 14, y - 14, 8, 0, 7); pen.fill(); } put(f, 42, "#222", pad + 44, 62); }
      y += 24;
    }
    return y + pad - 40;
  };
  c.width = W; c.height = draw(false);
  pen.fillStyle = "#fffaf0"; pen.fillRect(0, 0, c.width, c.height);
  draw(true);
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  if (!out) throw new Error("other");
  return out;
}
