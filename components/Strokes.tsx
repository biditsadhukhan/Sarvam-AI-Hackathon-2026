/* The colours of the pictures. A picture is a list of shapes: with a `tint` a shape is filled, without one it is a line. */
export const M = { ink: "#33454f", grey: "#93a4ab", blue: "#3f8fe0", teal: "#1fa39a", green: "#5aa845", yellow: "#f0b323", gold: "#ee8a3a", red: "#e5574e", purple: "#9166d6", /** White in the dark too, for milk and rice; ink with a tint is the colour of the page. */ white: "#d3dce0" };
export type Stroke = [d: string, color: string, tint?: number];

export const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
export const oval = (x: number, y: number, a: number, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 1 ${2 * a} 0a${a} ${b} 0 1 1 ${-2 * a} 0z`;

const mix = (color: string, part: number, other = 255) => `#${[1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * part + other * (1 - part)).toString(16).padStart(2, "0")).join("")}`;
/** Solid shapes. A light tint gives a light tone of the colour, and the rim is a darker tone of the same colour, so that shapes of one colour stay apart. White paper and metal have an ink rim. */
export const Strokes = ({ of }: { of: Stroke[] }) => <g strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">{of.map(([d, color, tint], i) => {
  const solid = color === M.ink ? (tint === 1 ? "var(--draw)" : "var(--paper)") : mix(color, Math.min(1, .5 + (tint ?? 0)));
  return <path key={i} d={d} fill={tint ? solid : "none"} stroke={tint && color !== M.ink ? mix(color, .82, 0) : color === M.ink ? "var(--draw)" : color} />;
})}</g>;
