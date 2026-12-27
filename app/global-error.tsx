"use client";
import { useEffect } from "react";
import { APP_NAME } from "@/lib/brand";

/** When the layout itself breaks. Nothing of the app can be counted on here, not its styles, fonts or languages, so this brings its own and is in English. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  const button = { padding: "14px 28px", border: 0, borderRadius: 16, background: "#ffee58", color: "#14130a", font: "inherit", cursor: "pointer" };
  return <html lang="en"><body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeContent: "center", justifyItems: "center", gap: 20, padding: 24, boxSizing: "border-box", background: "#000", color: "#fff", font: "20px/1.4 Georgia, serif", textAlign: "center" }}>
    <title>{`Something went wrong · ${APP_NAME}`}</title>
    <h1 style={{ margin: 0, fontSize: 32, fontWeight: 400 }}>Something went wrong.</h1>
    <button style={button} onClick={retry}>Try again</button>
    <a style={{ color: "#58c4dd" }} href="/">Back to start</a>
  </body></html>;
}
