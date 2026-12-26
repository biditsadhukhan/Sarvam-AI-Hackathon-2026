/** What a prescription says, in a form that a person can check and the voice helper can read out. */
export const TIMES = ["morning", "noon", "evening", "night"] as const;
export type Time = (typeof TIMES)[number];
export const UNITS = ["tablet", "capsule", "ml", "drops", "use"] as const;
export type Unit = (typeof UNITS)[number];
/** "other" is weekly, on alternate days, or anything else that is not every day. Reading one of those out as daily could kill someone. */
export type How = "daily" | "needed" | "other";
export type Field = "name" | "when" | "amount" | "food" | "days";
export type Medicine = { name: string; unit: Unit; how: How; /** How much at each of TIMES. */ doses: number[]; food: "before" | "after" | null; days: number | null };
export type Found = Medicine & { /** What the app could not read for certain, so that a person looks there first. */ look: Field[]; /** The words on the paper. */ paper: string };
export type Written = { name?: unknown; how_often?: unknown; amount?: unknown; food?: unknown; duration?: unknown };

export const MOST = 12, LONGEST_NAME = 60;
const plain = (x: unknown) => (typeof x === "string" && !/^(null|none|n\/?a|-+)$/i.test(x.trim()) ? x.normalize("NFKC").replace(/\s+/g, " ").trim() : "");
const number = (s: string): number => { // 1, 1.5, 1/2, 1 1/2
  const m = s.trim().match(/^(?:(\d+)\s+)?(\d+)\s*[/⁄]\s*(\d+)$/);
  return m ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]) : Number(s);
};
const N = String.raw`\d+\s+\d\s*[/⁄]\s*\d|\d+\s*[/⁄]\s*\d+|\d+(?:\.\d+)?`;
const ONE = "(?:o\\.?d\\.?|once(?: a day| daily)?|q\\.?d\\.?|daily|every ?day)", has = (s: string, re: string) => new RegExp(`(?:^|[^a-z])(?:${re})(?![a-z])`, "i").test(s);

/** Turns the usual shorthand into times of the day. Whatever is not certain is left for the person: this never guesses in silence. */
export function read(w: Written, sure = true): Found | null {
  const name = plain(w.name).slice(0, LONGEST_NAME);
  if (!name) return null;
  const often = plain(w.how_often), amount = plain(w.amount), food = plain(w.food), long = plain(w.duration), all = `${often} ${food} ${long}`;
  const look = new Set<Field>(sure ? [] : ["name"]);

  const unit: Unit = has(`${name} ${amount}`, "syr|syrup|susp|suspension|ml|liquid|solution") ? "ml" : has(`${name} ${amount}`, "drops?|gtt") ? "drops"
    : has(name, "oint|ointment|cream|gel|lotion|inhaler|inh|puffs?|spray|inj|injection|patch|powder|sachet|insulin") ? "use" : has(name, "caps?|capsules?") ? "capsule" : "tablet";

  let how: How = "daily", doses = [0, 0, 0, 0];
  const pattern = often.match(new RegExp(`(?:^|[^\\d/.])(${N}|[xX×])((?:\\s*[-–—+]\\s*(?:${N}|[xX×])){2,3})(?![\\d/])`));
  const part = (s: string) => (/^[x×]$/i.test(s.trim()) ? 0 : number(s));
  // The amount taken at once. "500 mg" is the strength, so it is no amount.
  const counted = amount.match(new RegExp(`(${N})\\s*(?:tabs?|tablets?|caps?|capsules?|ml|drops?|gtt|puffs?|t)?\\.?(?:\\s|$)`, "i")), each = counted && !/\d\s*(mg|mcg|µg|g|iu|%)/i.test(amount) ? number(counted[1]) : null;

  if (has(all, "weekly|once (?:a|per|every) week|per week|every week|alternate|alt|e\\.?o\\.?d|q\\.?o\\.?d|every other|monthly|once (?:a|per) month|fortnight|stat|once only|single dose|sun|mon|tue|wed|thu|fri|sat|sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|\\d+ ?times? (?:a|per) week")) { how = "other"; look.add("when"); }
  else if (has(all, "s\\.?o\\.?s|p\\.?r\\.?n|as needed|if needed|when needed|if required|when required|only if")) how = "needed";
  else if (pattern) {
    const four = [pattern[1], ...pattern[2].split(/\s*[-–—+]\s*/).filter(Boolean)].map(part);
    doses = four.length === 4 ? four : [four[0], four[1], 0, four[2]];
    if (each && each !== 1 && four.every((d) => d === 0 || d === 1)) doses = doses.map((d) => d * each); // "5 ml, 1-0-1"
    else if (unit === "ml" || unit === "drops") look.add("amount");
  } else {
    const at = has(often, "q\\.?i\\.?d|q\\.?d\\.?s|4 times|four times") ? [1, 1, 1, 1] : has(often, "t\\.?d\\.?s|t\\.?i\\.?d|thrice|3 times|three times") ? [1, 1, 0, 1] : has(often, "b\\.?d\\.?s?|b\\.?i\\.?d|twice|2 times|two times") ? [1, 0, 0, 1]
      : TIMES.map((_, i) => Number(has(often, ["morning|mane|a\\.?m|breakfast", "noon|afternoon|lunch", "evening", "night|bed ?time|h\\.?s|nocte|dinner|p\\.?m"][i])));
    if (at.some(Boolean)) doses = at.map((x) => x * (each ?? 1));
    else { look.add("when"); if (has(often, ONE)) doses = [each ?? 1, 0, 0, 0]; } // once a day, but the paper does not say when
    if (each === null && unit !== "use") look.add("amount");
  }
  if (doses.some((d) => !Number.isFinite(d) || d < 0 || d > 50)) { doses = [0, 0, 0, 0]; look.add("when"); look.add("amount"); }
  if (how === "daily" && !doses.some(Boolean)) look.add("when");

  const before = has(all, "a\\.?c|before|empty stomach|b/?f"), after = has(all, "p\\.?c|after|with (?:food|meals?)|a/?f");
  if ((food && !before && !after) || (before && after)) look.add("food");

  const span = long.match(/(\d+)\s*(?:[/⁄]\s*(7|52|12)(?!\d)|(d|days?|w|wks?|weeks?|m|months?|mths?)\b)/i), by = span?.[2] ?? span?.[3]?.[0].toLowerCase();
  const days = span ? Number(span[1]) * ({ "7": 1, d: 1, "52": 7, w: 7, "12": 30, m: 30 }[by!] ?? 0) : null;
  if ((long && !days) || (days ?? 0) > 365) look.add("days");

  return { name, unit, how, doses, food: before === after ? null : before ? "before" : "after", days: days && days <= 365 ? days : null, look: [...look], paper: [often, amount, food, long].filter(Boolean).join(" · ") };
}

/** A medicine as a browser sent it, or null when a part of it makes no sense. */
export function clean(x: unknown): Medicine | null {
  const m = x as Medicine | null;
  if (!m || typeof m.name !== "string" || !UNITS.includes(m.unit) || !["daily", "needed", "other"].includes(m.how) || !Array.isArray(m.doses) || m.doses.length !== 4) return null;
  const name = m.name.normalize("NFC").replace(/[\p{C}<>]/gu, "").replace(/\s+/g, " ").trim(), doses = m.doses.map(Number);
  if (!name || name.length > LONGEST_NAME || doses.some((d) => !Number.isFinite(d) || d < 0 || d > 50 || d * 4 !== Math.round(d * 4)) || (m.how === "daily" && !doses.some(Boolean))) return null;
  if (m.food !== null && m.food !== "before" && m.food !== "after") return null;
  if (m.days !== null && !(Number.isInteger(m.days) && m.days > 0 && m.days <= 365)) return null;
  return { name, unit: m.unit, how: m.how, doses, food: m.food, days: m.days };
}

/** Whether the patient said back every medicine that the talk asks about. One that was skipped, because the talk ended early, does not count as known. */
export const saidAll = (medicines: Medicine[], knows: (boolean | null)[]) => medicines.some((m) => m.how === "daily") && medicines.every((m, i) => m.how !== "daily" || knows[i] === true);
