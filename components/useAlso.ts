"use client";
import { useReady } from "./FirstRun";
import { part, person, type Person } from "./places";
import { useSettings } from "./useSettings";

/** The other parts for someone. Practise and Games wait for words a speaker has checked. */
export function useAlso() {
  const { language } = useSettings(), ready = useReady().includes(language);
  return (p: Person) => person(p).also.filter((x) => ready || !part(x).waits);
}
