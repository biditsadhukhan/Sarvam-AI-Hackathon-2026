/** The judge's lines, "2 | what they said about it | Y". Null when a sentence has no verdict: a guess would tell the sender something that is not so. A sentence nobody said a word about is not understood, whatever the letter says. */
export function readHeard(text: string, points: number, said: string): { got: boolean[]; asked: string | null } | null {
  const v = new Map([...text.matchAll(/^\W*(\d+)\s*\|([^|\n]*)\|\s*([YN])\b/gm)].map((m) => [Number(m[1]) - 1, m[3] === "Y" && /\p{L}/u.test(m[2])]));
  const got = Array.from({ length: points }, (_, i) => v.get(i)), q = text.match(/^\s*Q\s*:\s*(.+)$/m)?.[1].replace(/["“”*]/g, "").trim() ?? "";
  if (got.includes(undefined)) return null;
  // "What do you mean?" is no question for the sender: the agent explains that part again anyway.
  return { got: got as boolean[], asked: q.split(/\s+/).length > 2 && /\p{L}[\p{L}\p{M}]/u.test(q) && q.length <= said.length + 20 ? q.slice(0, 200) : null };
}
/** The checker's lines, "2 | what stands there in English | Y". Null when a sentence has no verdict. One that is not there cannot be the same. */
export function readSame(text: string, sentences: number): boolean[] | null {
  const v = new Map([...text.matchAll(/^\W*(\d+)\s*\|([^|\n]*)\|\s*([YN])\b/gm)].map((m) => [Number(m[1]) - 1, m[3] === "Y" && /\p{L}/u.test(m[2])])), out = Array.from({ length: sentences }, (_, i) => v.get(i));
  return out.includes(undefined) ? null : out as boolean[];
}
/** "2 | what the line says in English". Null when a line is missing. */
export function readLines(text: string, lines: number): string[] | null {
  const v = new Map([...text.matchAll(/^\W*(\d+)\s*\|\s*(.*\p{L}.*)$/gmu)].map((m) => [Number(m[1]) - 1, m[2].trim()])), out = Array.from({ length: lines }, (_, i) => v.get(i));
  return out.includes(undefined) ? null : out as string[];
}
