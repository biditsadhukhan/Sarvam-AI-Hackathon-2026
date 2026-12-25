import type { Metadata } from "next";
import { Explain } from "@/components/explain/Explain";
import "../game/game.css";

export const metadata: Metadata = { title: "Will they understand you?", description: "Explain something about health, see which words your listener may miss, and say it again." };

export default function Page() { return <Explain />; }
