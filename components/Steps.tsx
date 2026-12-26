"use client";
import type { Text } from "@/lib/messages";
import { useSettings } from "./useSettings";

/** Where you are on the way through a part. */
export function Steps({ of, at }: { of: readonly Text[]; at: number }) {
  const { t, num } = useSettings();
  return <ol className="trail">{of.map((s, i) => <li key={s} className={i < at ? "past" : undefined} aria-current={i === at ? "step" : undefined}><b>{num(i + 1)}</b>{t(s)}</li>)}</ol>;
}
