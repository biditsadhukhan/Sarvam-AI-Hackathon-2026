"use client";
import { useReady } from "./FirstRun";
import { part, person, type Person, type Place } from "./places";
import { useSettings } from "./useSettings";

/** Leaves out Practise and Games where they wait for words a speaker has checked. */
export function useShown() {
  const { language } = useSettings(), ready = useReady().includes(language);
  return (parts: readonly Place[]) => parts.filter((x) => ready || !part(x).waits);
}
/** The other parts for someone. */
export function useAlso() {
  const shown = useShown();
  return (p: Person) => shown(person(p).also);
}
