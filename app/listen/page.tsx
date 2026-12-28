import type { Metadata } from "next";
import { Listen } from "@/components/listen/Listen";
import "../game/game.css";

export const metadata: Metadata = { title: "Did I say it clearly?", description: "Listen to a short message, and say what you understood.", robots: { index: false } };
export default function Page() { return <Listen />; }
