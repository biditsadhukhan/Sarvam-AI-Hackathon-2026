import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpeechTest } from "@/components/game/SpeechTest";
import { DRAFTS, liveItems } from "@/lib/game/bank";

export const metadata: Metadata = { title: "Speech test", robots: { index: false } };
export const dynamic = "force-dynamic";
export default function Page() {
  if (!DRAFTS) notFound();
  return <SpeechTest items={liveItems("bn")} />;
}
