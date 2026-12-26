import type { Metadata } from "next";
import { Challenge } from "@/components/challenge/Challenge";
import "../game/game.css";

export const metadata: Metadata = { title: "The grandmother challenge", description: "Talk for half a minute without English words. How much of your own language do you really know?" };
export default function Page() { return <Challenge />; }
