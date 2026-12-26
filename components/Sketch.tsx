import { useSettings } from "./useSettings";
import { box, M, oval, Strokes, type Stroke } from "./Strokes";

const PAPER: Stroke[] = [
  ["M24 26h150l26 26v222H24z", M.white, .05], ["M174 26v26h26", M.white], ["M46 60h64M46 76h40", M.grey],
  ["M46 104v24M46 104h9q9 0 9 6.5t-9 6.5h-9M54 117l14 16M68 121l-12 12", M.teal],
  ["M46 160h62M46 196h48M46 232h70", M.grey], ["M130 160h44M130 196h44M130 232h44", M.gold],
  ["M216 150h48M254 141l11 9-11 9", M.white],
];
const DAY: Stroke[] = [
  [oval(322, 78, 18), M.yellow, .25], ["M322 46v-10M322 120v-10M280 78h10M354 78h10M293 49l7 7M344 100l7 7M351 49l-7 7M300 100l-7 7", M.yellow],
  ["M340 214a26 26 0 1 1-28-35 21 21 0 0 0 28 35z", M.blue, .25], ["M356 172v12M350 178h12", M.blue],
  [oval(402, 78, 16, 9), M.white, .15], ["M402 69v18", M.white], [oval(402, 198, 16, 9), M.white, .15], ["M402 189v18", M.white],
  ["M430 76l8 8 15-17", M.teal], ["M430 196l8 8 15-17", M.teal],
  [box(278, 24, 190, 108), M.grey], [box(278, 148, 190, 108), M.grey],
];
/** A prescription on paper turning into what to take in the morning and at night. */
export const Prescription = () => <svg className="sketch" viewBox="0 0 480 300" aria-hidden="true"><Strokes of={[...PAPER, ...DAY]} /></svg>;

const DAYS = [0, 1, 3, 7, 21, 60], TOP = 56, FLOOR = 236, LEFT = 24, WIDE = 420;
const across = (day: number) => LEFT + WIDE * Math.sqrt(day / 64);
/** Why words come back after 1, 3, 7, 21 and 60 days: a word fades, and more slowly after each time it is said. */
export function Fading() {
  const { num } = useSettings();
  const falls: Stroke[] = DAYS.map((day, i) => {
    const a = across(day), b = i + 1 < DAYS.length ? across(DAYS[i + 1]) : LEFT + WIDE, low = TOP + [104, 88, 72, 58, 44, 4][i];
    return [`M${a} ${TOP}C${a + (b - a) * .25} ${TOP + (low - TOP) * .9} ${a + (b - a) * .55} ${low} ${b} ${low}`, M.yellow];
  });
  const lifts: Stroke[] = DAYS.slice(1).map((day, i) => [`M${across(day)} ${TOP + [104, 88, 72, 58, 44][i]}V${TOP + 7}`, M.grey]);
  return <svg className="sketch" viewBox="0 0 480 300" aria-hidden="true">
    <Strokes of={[[`M${LEFT} 30V${FLOOR}H468M460 ${FLOOR - 6}l9 6-9 6M${LEFT - 6} 38l6-9 6 9`, M.white], ...falls.flatMap((f, i) => (lifts[i] ? [f, lifts[i]] : [f]))]} />
    {DAYS.map((day, i) => <g key={day} className="pop" style={{ animationDelay: `${.3 + i * .16}s` }}><circle cx={across(day)} cy={TOP} r="5.5" fill={M.yellow} />{day > 0 && <><path d={`M${across(day)} ${FLOOR - 5}v10`} stroke={M.white} strokeWidth="2" /><text x={across(day)} y={FLOOR + 30} textAnchor="middle">{num(day)}</text></>}</g>)}
  </svg>;
}
