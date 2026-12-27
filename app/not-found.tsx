import type { Metadata } from "next";
import { Lost } from "@/components/Lost";

export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() { return <Lost title="This page is not here." about="The link may be old, or have a typing mistake in it." />; }
