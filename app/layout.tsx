import type { Metadata, Viewport } from "next";
import { Tiro_Bangla, Tiro_Devanagari_Hindi } from "next/font/google";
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
// For the word game in Hindi and Marathi. A browser fetches it only when a page shows Devanagari.
const primerHi = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari"], variable: "--primer-hi", preload: false });

export const metadata: Metadata = {
  title: "বর্ণখাতা: একদিন, এক অক্ষর",
  description: "A Bengali letter a day for children of 3 to 5, made from what they did today.",
};
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="bn" className={`${modern.variable} ${primer.variable} ${primerHi.variable}`}><body>{children}</body></html>;
}
