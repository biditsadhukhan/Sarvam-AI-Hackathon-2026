import type { Metadata } from "next";
import { Mirror } from "@/components/mirror/Mirror";
import "../game/game.css";

export const metadata: Metadata = { title: "Which words do I borrow?", description: "Talk for half a minute and see which languages your words came from." };
export default function Page() { return <Mirror />; }
