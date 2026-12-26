import type { Metadata } from "next";
import { GuidePage } from "@/components/guide/GuidePage";

export const metadata: Metadata = { title: "Guide", description: "What each part of the app does, in writing and out loud." };
export default function Page() { return <GuidePage />; }
