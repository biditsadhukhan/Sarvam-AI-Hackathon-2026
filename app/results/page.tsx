import type { Metadata } from "next";
import { Results } from "@/components/team/Results";

export const metadata: Metadata = { title: "Test results", robots: { index: false } };
export default function Page() { return <Results />; }
