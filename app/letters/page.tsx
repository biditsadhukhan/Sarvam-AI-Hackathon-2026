import type { Metadata } from "next";
import { App } from "@/components/App";

export const metadata: Metadata = { title: "Letters", description: "A letter a day for a small child, from what they did that day." };
export default function Page() { return <App />; }
