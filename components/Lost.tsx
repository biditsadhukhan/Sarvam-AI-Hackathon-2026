"use client";
import { useEffect, useRef } from "react";
import type { Text } from "@/lib/messages";
import { Listener } from "./Listener";
import { Top } from "./Top";
import { useSettings } from "./useSettings";

/** What stands in for a page that is not there, or, with `retry`, for one that broke. */
export function Lost({ title, about, retry }: { title: Text; about: Text; retry?: () => void }) {
  const { t } = useSettings(), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (retry) heading.current?.focus(); }, []); // a page that breaks changes under the reader, so say so
  // Plain links: loading the first page afresh also clears whatever broke.
  return <main className="scene on-landing">
    <Top />
    <section className="first with-face hue-blue">
      <Listener of="me" mood="puzzled" />
      <h1 ref={heading} tabIndex={-1}>{t(title)}</h1>
      <p className="lead">{t(about)}</p>
      <div className="act"><div className="doors">{retry
        ? <><button className="main" onClick={retry}>{t("Try again")}</button><a className="text" href="/">{t("Back to start")}</a></>
        : <a className="main link" href="/">{t("Back to start")}</a>}</div></div>
    </section></main>;
}
