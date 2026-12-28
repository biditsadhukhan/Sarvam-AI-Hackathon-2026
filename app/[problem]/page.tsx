import type { Metadata } from "next";
import { Problem } from "@/components/explain/Problem";
import { need, PAGES, type NeedId } from "@/components/places";

type Props = { params: Promise<{ problem: NeedId }> };
export const dynamicParams = false;
export const generateStaticParams = () => PAGES.map((problem) => ({ problem }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const x = need((await params).problem); return { title: x.title, description: `${x.skill}.` }; }
export default async function Page({ params }: Props) { return <Problem id={(await params).problem} />; }
