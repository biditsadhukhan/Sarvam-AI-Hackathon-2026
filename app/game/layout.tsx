import type { Viewport } from "next";
import { Tiro_Tamil, Tiro_Telugu } from "next/font/google";
import localFont from "next/font/local";
import "./game.css";

/* Computer Modern, the LaTeX face manim sets its text in. These files are KaTeX's (MIT). Indian scripts fall through to the Tiro faces. */
const modern = localFont({
  src: [
    { path: "./fonts/KaTeX_Main-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/KaTeX_Main-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/KaTeX_Main-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--modern", adjustFontFallback: false,
});
// The same family for the other scripts. A browser fetches these only when a page shows them.
const telugu = Tiro_Telugu({ weight: "400", subsets: ["telugu"], variable: "--primer-te", preload: false });
const tamil = Tiro_Tamil({ weight: "400", subsets: ["tamil"], variable: "--primer-ta", preload: false });

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) { return <div className={`scene-root ${modern.variable} ${telugu.variable} ${tamil.variable}`}>{children}</div>; }
