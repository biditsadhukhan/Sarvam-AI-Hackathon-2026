import type { Metadata } from "next";
import { Learn, type Lessons } from "@/components/Learn";
import lines from "@/data/learn-lines.json";
import { DRAFTS, liveItems } from "@/lib/game/bank";
import { LANGUAGES, type Language } from "@/lib/game/languages";
import type { LearnLine } from "@/lib/game/repeat";

export const metadata: Metadata = { title: "Listen and repeat", description: "Hear a word or a sentence, say it back, and move on." };

export default function Page() {
  const lessons = Object.fromEntries((Object.keys(LANGUAGES) as Language[]).map((l) => [l, {
    words: liveItems(l).map((i) => ({ id: i.id, native: i.native })),
    lines: (lines[l] as LearnLine[]).filter((x) => x.reviewer || DRAFTS),
  }])) as Lessons;
  return <Learn lessons={lessons} drafts={DRAFTS} />;
}
