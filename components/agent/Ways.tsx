"use client";
import { useEffect, useState } from "react";
import type { Language } from "@/lib/game/languages";
import { fill, loadMessages, type Text } from "@/lib/messages";
import { Code } from "./Code";
import "./agent.css";

/** A text to send, in the language of whoever gets it. */
export async function inTheirs(language: Language, text: Text, parts: Record<string, string> = {}) { return fill((await loadMessages(language).catch(() => ({} as Partial<Record<Text, string>>)))[text] ?? text, parts); }

/** The two shapes are from Simple Icons (CC0); the rest are the app's own. */
const ICONS = {
  whatsapp: <path fill="currentColor" stroke="none" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />,
  telegram: <path fill="currentColor" stroke="none" d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />,
  mail: <path d="M3 6h18v12H3zM3 7l9 6 9-6" />,
  code: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2" />,
  more: <path d="M12 15V4M8 7.500L12 3.500l4 4M6 11v8.500h12V11" />,
  copy: <path d="M9 9h11v11H9zM5 15H4V4h11v1" />,
  phone: <path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z" />,
} as const;
export const WayIcon = ({ of }: { of: keyof typeof ICONS }) => <svg className="way-icon" viewBox="0 0 24 24" aria-hidden="true">{ICONS[of]}</svg>;

/** Every way to hand over a link: the apps people already use, or a code for someone who is in the same room. `to`: a WhatsApp number that opens the right chat. Nothing is sent from here: the person's own app does that. */
export function Ways({ text, link, subject, to, near, t }: { text: string; link: string; subject: string; to?: string | null; /** They may be in the same room, so a code to scan is offered. */ near?: boolean; t: (text: Text) => string }) {
  const [copied, setCopied] = useState(false), [code, setCode] = useState(false), [share, setShare] = useState(false), url = `${location.origin}/listen#${link}`, all = `${text}\n${url}`;
  const query = (fields: Record<string, string>) => new URLSearchParams(fields).toString().replace(/\+/g, "%20");
  useEffect(() => { setShare(typeof navigator.share === "function"); }, []);
  useEffect(() => { setCopied(false); }, [link]);
  const copy = async () => { try { await navigator.clipboard.writeText(all); setCopied(true); } catch {} };
  return <div className="send-ways">
    <a className="main link is-first" href={`https://wa.me/${to ?? ""}?${query({ text: all })}`} target="_blank" rel="noreferrer"><WayIcon of="whatsapp" /><span>{t("Send on WhatsApp")}</span></a>
    <div className="send-more">
      <a className="wide link" href={`https://t.me/share/url?${query({ url, text })}`} target="_blank" rel="noreferrer"><WayIcon of="telegram" /><span>Telegram</span></a>
      <a className="wide link" href={`mailto:?${query({ subject, body: all })}`}><WayIcon of="mail" /><span>{t("Email")}</span></a>
      {share && <button className="wide" onClick={() => { navigator.share({ title: subject, text, url }).catch(() => {}); }}><WayIcon of="more" /><span>{t("More apps")}</span></button>}
      <button className="wide" onClick={copy}><WayIcon of="copy" /><span aria-live="polite">{t(copied ? "Copied. Now send it!" : "Copy the link")}</span></button>
      {near && <button className="wide" aria-expanded={code} onClick={() => setCode(!code)}><WayIcon of="code" /><span>{t("Code to scan")}</span></button>}</div>
    {code && <Code url={url} t={t} />}</div>;
}
