import type { Metadata, Viewport } from "next";
import { Tiro_Bangla, Tiro_Devanagari_Hindi, Tiro_Tamil, Tiro_Telugu } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

/* Computer Modern, the LaTeX face manim sets its text in. These files are KaTeX's (MIT). Indian scripts fall through to the Tiro faces. */
const modern = localFont({
  src: [
    { path: "./fonts/KaTeX_Main-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/KaTeX_Main-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/KaTeX_Main-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--modern", adjustFontFallback: false,
});
const primer = Tiro_Bangla({ weight: "400", subsets: ["bengali", "latin"], variable: "--primer" });
// For the other languages to learn. A browser fetches these only when a page shows their script.
const primerHi = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari"], variable: "--primer-hi", preload: false });
const telugu = Tiro_Telugu({ weight: "400", subsets: ["telugu"], variable: "--primer-te", preload: false });
const tamil = Tiro_Tamil({ weight: "400", subsets: ["tamil"], variable: "--primer-ta", preload: false });

export const metadata: Metadata = {
  title: "Borno Khata",
  description: "Learn Bengali, Hindi, Marathi, Telugu or Tamil by listening and speaking.",
};
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={[modern, primer, primerHi, telugu, tamil].map((f) => f.variable).join(" ")}><body>{children}</body></html>;
}
