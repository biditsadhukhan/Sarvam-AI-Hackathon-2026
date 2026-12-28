"use client";
import { useState } from "react";
import type { Language } from "@/lib/game/languages";
import { fill, loadMessages, type Text } from "@/lib/messages";
import "./talk.css";

/** A text to send, in the language of whoever gets it. */
export async function inTheirs(language: Language, text: Text) { return fill((await loadMessages(language).catch(() => ({} as Partial<Record<Text, string>>)))[text] ?? text, {}); }

/** Two ways to hand over a link: WhatsApp, which nearly everyone has, or copied for anything else. `text` stands before the link. */
export function Send({ text, link, t }: { text: string; link: string; t: (text: Text) => string }) {
  const [copied, setCopied] = useState(false), url = `${location.origin}/listen#${link}`;
  const copy = async () => { try { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); } catch {} };
  return <div className="hand"><a className="main link" href={`https://wa.me/?${new URLSearchParams({ text: `${text}\n${url}` }).toString().replace(/\+/g, "%20")}`} target="_blank" rel="noreferrer">{t("Send on WhatsApp")}</a>
    <button className="wide" onClick={copy}><span aria-live="polite">{t(copied ? "Copied. Now send it!" : "Copy the link")}</span></button></div>;
}
