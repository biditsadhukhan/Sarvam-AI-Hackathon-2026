/**
 * Turns one written word into another the way manim's Transform does. Each word becomes a distance field (how far every point is from the
 * nearest edge of the letters), and a blend of two fields has a clean outline at every step. It works for any script the browser can draw.
 */
type Field = { w: number; h: number; d: Float32Array };
const FAR = 1e9;

/** Squared distance to the nearest zero along one line (Felzenszwalb and Huttenlocher). */
function pass(f: Float32Array, n: number, out: Float32Array, v: Int32Array, z: Float32Array) {
  let k = 0;
  v[0] = 0; z[0] = -FAR; z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      const r = v[k];
      s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r);
      if (s > z[k]) break;
      k--;
    }
    v[++k] = q; z[k] = s; z[k + 1] = FAR;
  }
  for (let q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; out[q] = (q - v[j]) ** 2 + f[v[j]]; }
}
function distance(grid: Float32Array, w: number, h: number) {
  const n = Math.max(w, h), f = new Float32Array(n), o = new Float32Array(n), v = new Int32Array(n + 1), z = new Float32Array(n + 2);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = grid[y * w + x]; pass(f, h, o, v, z); for (let y = 0; y < h; y++) grid[y * w + x] = o[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = grid[y * w + x]; pass(f, w, o, v, z); for (let x = 0; x < w; x++) grid[y * w + x] = Math.sqrt(o[x]); }
  return grid;
}

function field(text: string, font: string, h: number, base: number): Field {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.font = font;
  const w = canvas.width = Math.ceil(pen.measureText(text).width) + 24;
  canvas.height = h;
  pen.font = font; pen.fillText(text, 12, base);
  const ink = pen.getImageData(0, 0, w, h).data, out = new Float32Array(w * h), into = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = ink[i * 4 + 3] / 255; // the soft edge of the letters places the outline between pixels
    out[i] = a === 0 ? FAR : Math.max(0, .5 - a) ** 2;
    into[i] = a === 1 ? FAR : Math.max(0, a - .5) ** 2;
  }
  distance(out, w, h); distance(into, w, h);
  for (let i = 0; i < w * h; i++) out[i] -= into[i];
  return { w, h, d: out };
}

/** Prepares a change from one word to another. `font` is used at `size` pixels. The picture it paints is centred on x, with the line of writing at y. */
export function morph(from: string, to: string, font: (px: number) => string, sizes: [number, number]) {
  const h = Math.ceil(Math.max(...sizes) * 2), base = Math.round(h * .64);
  const a = field(from, font(sizes[0]), h, base), b = field(to, font(sizes[1]), h, base);
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!;
  canvas.width = Math.max(a.w, b.w); canvas.height = h;
  return (to: CanvasRenderingContext2D, x: number, y: number, t: number, color: [number, number, number]) => {
    const w = Math.round(a.w + (b.w - a.w) * t), img = pen.createImageData(w, h), px = img.data;
    const swell = 4 * t * (1 - t) * h * .022; // thicker halfway, so that thin strokes that do not meet still hold together
    const at = (f: Field, u: number, row: number) => {
      const s = u * (f.w - 1), i = Math.min(f.w - 2, Math.floor(s)), k = s - i;
      return f.d[row + i] * (1 - k) + f.d[row + i + 1] * k;
    };
    for (let yy = 0, p = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++, p += 4) {
      const u = xx / (w - 1), d = at(a, u, yy * a.w) * (1 - t) + at(b, u, yy * b.w) * t - swell;
      if (d >= .5) continue;
      px[p] = color[0]; px[p + 1] = color[1]; px[p + 2] = color[2]; px[p + 3] = d <= -.5 ? 255 : (.5 - d) * 255;
    }
    pen.clearRect(0, 0, canvas.width, h); pen.putImageData(img, 0, 0);
    to.drawImage(canvas, 0, 0, w, h, x - w / 2, y - base, w, h);
  };
}
