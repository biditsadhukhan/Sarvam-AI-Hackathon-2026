import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpeechTest } from "@/components/game/SpeechTest";
import { DRAFTS, isLanguage, liveItems } from "@/lib/game/bank";

export const metadata: Metadata = { title: "Speech test", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ language?: string }> }) {
  if (!DRAFTS) notFound();
  const { language: asked } = await searchParams;
  const language = isLanguage(asked) ? asked : "bn";
  return <SpeechTest key={language} language={language} items={liveItems(language)} />;
}
