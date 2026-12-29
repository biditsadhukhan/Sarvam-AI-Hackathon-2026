"use client";
import { LINES } from "@/lib/agent/course";
import { part } from "../places";
import { useSettings } from "../useSettings";
import { Bars } from "./Call";
import "./agent.css";

/** On the first page: the other way to close the gap. You can learn to explain it, or have the agent do it for you now. */
export function Handover() {
  const { t, num } = useSettings();
  return <section className="handover"><div>
    <h2>{t("Or let the agent explain it for you")}</h2>
    <p className="lead">{t("Tell it once. The agent talks to your patient, your customer or your family, and keeps explaining until they can say it back.")}</p>
    <a className="main link" href={part("agent").href}>{t("Give it a message")}</a>
    <p className="small">{t("By a link on WhatsApp, Telegram or email. They need no app and no account.")}</p></div>
    <figure aria-hidden="true"><Bars /><blockquote>{t(LINES.ask)}</blockquote>
      <div className="call-dots"><i data-got /><i data-got /><i data-got /><i data-at /></div>
      <figcaption>{t("Clear so far: {n} of {all}", { n: num(3), all: num(4) })}</figcaption></figure></section>;
}
