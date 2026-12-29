import { flat, MOST_POINTS } from "@/lib/explain/link";
import { sentences } from "@/lib/message/text";

const count = (s: string) => s.split(" ").length;
/** A message as single things to understand, one sentence each. "Namaste, sister." and a lone word are nothing to understand, so they go with the sentence beside them. */
export function toPoints(text: string): string[] {
  const out: string[] = [];
  let greeting = "";
  for (const s of sentences(text).map(flat)) {
    if (!out.length && !greeting && count(s) <= 2) greeting = s;
    else if (count(s) === 1 && out.length) out[out.length - 1] += ` ${s}`;
    else { out.push(greeting ? `${greeting} ${s}` : s); greeting = ""; }
  }
  return greeting ? [greeting, ...out] : out;
}
export const tooMany = (points: string[]) => points.length > MOST_POINTS;
