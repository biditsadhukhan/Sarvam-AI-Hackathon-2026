import type { Metadata } from "next";
import { App } from "@/components/App";

export const metadata: Metadata = { title: "Story time", description: "Very short stories for small children, told by a voice that laughs, whispers and calls out." };
export default function Page() { return <App stories />; }
