import type { Metadata } from "next";
import { Practice } from "@/components/practice/Practice";
import "../game/game.css";

export const metadata: Metadata = { title: "My practice", description: "The hard words you said come back until the easier ones come first." };
export default function Page() { return <Practice />; }
