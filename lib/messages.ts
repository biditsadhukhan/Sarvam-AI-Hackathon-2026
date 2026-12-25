import type bn from "@/messages/bn.json";
import { type Screens } from "./game/languages";

/** The English text is the key. messages/bn.json lists every text of the screens, and the other files in messages/ translate the same ones. */
export type Text = keyof typeof bn;
export type Messages = Partial<Record<Text, string>>;
/** Picks a text in the language of the screens and fills in its {parts}. `{language}` is always the language being learned. */
export type T = (text: Text, parts?: Record<string, string>) => string;

const FILES: Record<Exclude<Screens, "en">, () => Promise<{ default: Messages }>> = {
  hi: () => import("@/messages/hi.json"), bn: () => import("@/messages/bn.json"), mr: () => import("@/messages/mr.json"), te: () => import("@/messages/te.json"),
  ta: () => import("@/messages/ta.json"), gu: () => import("@/messages/gu.json"), kn: () => import("@/messages/kn.json"), ml: () => import("@/messages/ml.json"),
  od: () => import("@/messages/od.json"), pa: () => import("@/messages/pa.json"),
};
export const loadMessages = async (screens: Screens): Promise<Messages> => (screens === "en" ? {} : (await FILES[screens]()).default);
export const fill = (text: string, parts: Record<string, string>) => text.replace(/\{(\w+)\}/g, (whole, name) => parts[name] ?? whole);
