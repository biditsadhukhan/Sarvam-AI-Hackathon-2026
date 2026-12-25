import type { Metadata } from "next";
import { Game } from "@/components/game/Game";

export const metadata: Metadata = { title: "শব্দের খেলা", description: "See a picture, say its Bengali word." };
export default function Page() { return <Game />; }
