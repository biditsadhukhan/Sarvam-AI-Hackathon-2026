import type { Metadata } from "next";
import { Review } from "@/components/team/Review";

export const metadata: Metadata = { title: "Check our words", robots: { index: false } };
export default function Page() { return <Review />; }
