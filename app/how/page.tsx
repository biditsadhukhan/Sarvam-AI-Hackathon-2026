import type { Metadata } from "next";
import { How } from "@/components/explain/How";
import "../game/game.css";

export const metadata: Metadata = { title: "How a lesson goes", description: "You say it, see which words may be hard, answer their questions, and practise the easier words." };
export default function Page() { return <How />; }
