"use client";
import { useEffect } from "react";
import { Lost } from "@/components/Lost";

export default function Broken({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <Lost title="Something went wrong on this page." about="Try again. If it still does not work, go back to start." retry={retry} />;
}
