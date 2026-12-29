"use client";
import { useEffect, useState } from "react";
import type { Text } from "@/lib/messages";

/** The link as a QR code, for someone who is in the same room: at the counter of a clinic they hold their own phone over it. It is drawn here, so the message goes nowhere. */
export function Code({ url, t }: { url: string; t: (text: Text) => string }) {
  const [made, setMade] = useState<{ size: number; path: string } | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    import("qrcode-generator").then(({ default: qrcode }) => {
      const code = qrcode(0, "L"); // the smallest that holds it, with the least repair data, so that the squares stay large
      code.addData(url); code.make();
      const size = code.getModuleCount();
      let path = "";
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`;
      if (live) setMade({ size: size + 8, path });
    }).catch(() => { if (live) setMade(null); }); // it holds up to 2953 letters
    return () => { live = false; };
  }, [url]);
  if (made === undefined) return <div className="send-code" aria-busy="true" />;
  return <figure className="send-code">{made ? <><svg viewBox={`0 0 ${made.size} ${made.size}`} shapeRendering="crispEdges" role="img" aria-label={t("Code to scan")}><path d={`M0 0h${made.size}v${made.size}H0z`} fill="#fff" /><path d={made.path} fill="#000" /></svg>
    <figcaption>{t("They open the camera of their own phone and hold it over this.")}</figcaption></> : <figcaption>{t("This message is too long for a code. Send the link instead.")}</figcaption>}</figure>;
}
