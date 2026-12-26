import type { Metadata, Viewport } from "next";
import { Noto_Serif_Gujarati, Noto_Serif_Malayalam, Noto_Serif_Oriya, Tiro_Bangla, Tiro_Devanagari_Hindi, Tiro_Gurmukhi, Tiro_Kannada, Tiro_Tamil, Tiro_Telugu } from "next/font/google";
import localFont from "next/font/local";
import { FirstRun } from "@/components/FirstRun";
import { Guide } from "@/components/guide/Guide";
import { Foot } from "@/components/Powered";
import { APP_ABOUT, APP_NAME } from "@/lib/brand";
import { liveItems } from "@/lib/game/bank";
import { LANGUAGE_LIST } from "@/lib/game/languages";
import "./globals.css";

/* Computer Modern, the LaTeX face manim sets its text in. These files are KaTeX's (MIT). Indian scripts fall through to the faces below. */
const modern = localFont({
  src: [
    { path: "./fonts/KaTeX_Main-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/KaTeX_Main-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/KaTeX_Main-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--modern", adjustFontFallback: false,
});
// A browser fetches each of these only when a page shows its script. Tiro has no Gujarati, Malayalam or Odia.
const bengali = Tiro_Bangla({ weight: "400", subsets: ["bengali", "latin"], variable: "--primer", preload: false });
const devanagari = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari"], variable: "--primer-hi", preload: false });
const telugu = Tiro_Telugu({ weight: "400", subsets: ["telugu"], variable: "--primer-te", preload: false });
const tamil = Tiro_Tamil({ weight: "400", subsets: ["tamil"], variable: "--primer-ta", preload: false });
const kannada = Tiro_Kannada({ weight: "400", subsets: ["kannada"], variable: "--primer-kn", preload: false });
const gurmukhi = Tiro_Gurmukhi({ weight: "400", subsets: ["gurmukhi"], variable: "--primer-pa", preload: false });
const gujarati = Noto_Serif_Gujarati({ weight: "400", subsets: ["gujarati"], variable: "--primer-gu", preload: false });
const malayalam = Noto_Serif_Malayalam({ weight: "400", subsets: ["malayalam"], variable: "--primer-ml", preload: false });
const odia = Noto_Serif_Oriya({ weight: "400", subsets: ["oriya"], variable: "--primer-od", preload: false });

export const metadata: Metadata = { title: { default: APP_NAME, template: `%s · ${APP_NAME}` }, description: APP_ABOUT };
export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

const READY = LANGUAGE_LIST.filter((l) => liveItems(l).length > 0);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={[modern, bengali, devanagari, telugu, tamil, kannada, gurmukhi, gujarati, malayalam, odia].map((f) => f.variable).join(" ")}>
    <body><FirstRun ready={READY}>{children}<Foot /><Guide /></FirstRun></body></html>;
}
