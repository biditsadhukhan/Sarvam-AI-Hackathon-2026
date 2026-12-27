import { useSettings } from "./useSettings";
import { box, M, oval, Strokes, type Stroke } from "./Strokes";

const PAPER: Stroke[] = [
  ["M24 26h150l26 26v222H24z", M.ink, .05], ["M174 26v26h26", M.ink], ["M46 60h64M46 76h40", M.grey],
  ["M46 104v24M46 104h9q9 0 9 6.5t-9 6.5h-9M54 117l14 16M68 121l-12 12", M.teal],
  ["M46 160h62M46 196h48M46 232h70", M.grey], ["M130 160h44M130 196h44M130 232h44", M.gold],
  ["M216 150h48M254 141l11 9-11 9", M.ink],
];
const DAY: Stroke[] = [
  [oval(322, 78, 18), M.yellow, .25], ["M322 46v-10M322 120v-10M280 78h10M354 78h10M293 49l7 7M344 100l7 7M351 49l-7 7M300 100l-7 7", M.yellow],
  ["M340 214a26 26 0 1 1-28-35 21 21 0 0 0 28 35z", M.blue, .25], ["M356 172v12M350 178h12", M.blue],
  [oval(402, 78, 16, 9), M.ink, .15], ["M402 69v18", M.ink], [oval(402, 198, 16, 9), M.ink, .15], ["M402 189v18", M.ink],
  ["M430 76l8 8 15-17", M.teal], ["M430 196l8 8 15-17", M.teal],
  [box(278, 24, 190, 108), M.grey], [box(278, 148, 190, 108), M.grey],
];
/** A prescription on paper turning into what to take in the morning and at night. */
export const Prescription = () => <svg className="sketch" viewBox="0 0 480 300" aria-hidden="true"><Strokes of={[...PAPER, ...DAY]} /></svg>;

const DAYS = [1, 3, 7, 21, 60];
/** Why words come back after 1, 3, 7, 21 and 60 days: each time the word is said it stays for longer. */
export function Fading() {
  const { days } = useSettings();
  return <svg className="sketch" viewBox="0 0 480 308" aria-hidden="true">
    {DAYS.map((day, i) => { const x = 20 + i * 90, high = 50 + i * 38; return <g key={day}>
      <rect x={x} y={252 - high} width="78" height={high} rx="14" fill={`color-mix(in srgb, var(--brand) ${22 + i * 18}%, var(--card))`} />
      <circle cx={x + 39} cy={252 - high} r="19" fill="var(--card)" stroke="var(--easy)" strokeWidth="4" /><path d={`M${x + 31} ${252 - high}l6 6 11-12`} fill="none" stroke="var(--easy)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* The number and the word for days on lines of their own: the word is long in some languages. */}
      <text y="278" textAnchor="middle">{days(day).split(/\s+/).map((s, n) => <tspan key={n} x={x + 39} dy={n && 20}>{s}</tspan>)}</text></g>; })}
  </svg>;
}
