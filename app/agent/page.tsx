import type { Metadata } from "next";
import { Give } from "@/components/agent/Give";
import { canCall } from "@/lib/agent/phone";
import "../game/game.css";

export const metadata: Metadata = { title: "Let the agent explain it", description: "Give the agent a message. It explains it to your patient, customer or family by voice, in their language, until they can say it back." };
export default function Page() { return <Give calls={canCall()} />; }
