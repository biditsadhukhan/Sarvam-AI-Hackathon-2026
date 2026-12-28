import type { Metadata } from "next";
import { Explain } from "@/components/explain/Explain";
import { lessonsOf, need, PAGES, slugsOf, type NeedId } from "@/components/places";
import "../../game/game.css";

type Props = { params: Promise<{ problem: NeedId; lesson: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => PAGES.flatMap((problem) => slugsOf(need(problem)).map((lesson) => ({ problem, lesson })));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { problem, lesson } = await params, x = need(problem);
  return { title: `${lessonsOf(x).find((l) => l.topic.id === lesson)?.topic.title ?? x.free!.title} · ${x.title}`, description: `${x.skill}.` };
}
export default async function Page({ params }: Props) { const { problem, lesson } = await params; return <Explain key={`${problem}/${lesson}`} problem={problem} slug={lesson} />; }
