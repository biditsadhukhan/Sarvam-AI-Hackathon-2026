import type { Metadata } from "next";
import { Suspense } from "react";
import { Code } from "@/components/code/Code";

export const metadata: Metadata = { title: "Read code in your own language", description: "Paste the link of a public project on GitHub or GitLab. See it as a map, hear what each part does in your language, and ask about any line." };
export default function Page() { return <Suspense><Code /></Suspense>; }
