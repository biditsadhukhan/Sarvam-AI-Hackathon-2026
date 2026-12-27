"use client";
import { useSyncExternalStore } from "react";
import { GROUND, KEY } from "./early";

/* Light or dark. It follows the device until someone picks the other one here, and again once they pick what the device has. */
type Theme = "light" | "dark";

const listeners = new Set<() => void>();
const device = () => matchMedia("(prefers-color-scheme: dark)");
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const shown = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
function show(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.getElementById("bar-colour")?.setAttribute("content", GROUND[theme]);
  listeners.forEach((f) => f());
}
const follow = () => { const own = saved(); show(own === "dark" || own === "light" ? own : device().matches ? "dark" : "light"); };
function subscribe(f: () => void) {
  if (!listeners.size) { device().addEventListener("change", follow); addEventListener("storage", follow); }
  listeners.add(f);
  return () => { listeners.delete(f); if (!listeners.size) { device().removeEventListener("change", follow); removeEventListener("storage", follow); } };
}
export function flip() {
  const next = shown() === "dark" ? "light" : "dark";
  try { if ((next === "dark") === device().matches) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch {}
  show(next);
}
export const useTheme = () => useSyncExternalStore(subscribe, shown, () => "light" as Theme);
