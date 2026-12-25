import type { Metadata } from "next";
import { Mirror } from "@/components/mirror/Mirror";

export const metadata: Metadata = { title: "Language mirror", description: "Talk for half a minute, see which languages your words came from, and hear the native words for them." };
export default function Page() { return <Mirror />; }
