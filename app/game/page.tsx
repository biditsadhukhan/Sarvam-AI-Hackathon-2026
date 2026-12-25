import type { Metadata } from "next";
import { Game } from "@/components/game/Game";

export const metadata: Metadata = { title: "Word game", description: "See a picture, say its own word." };
export default function Page() { return <Game />; }
