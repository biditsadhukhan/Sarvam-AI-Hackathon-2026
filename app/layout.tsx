import type { Metadata, Viewport } from "next";
import { Allura, Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Odia, Anek_Tamil, Anek_Telugu } from "next/font/google";
import { FirstRun } from "@/components/FirstRun";
import { Guide } from "@/components/guide/Guide";
import { EARLY } from "@/components/early";
import { Foot } from "@/components/Powered";
import { APP_ABOUT, APP_NAME } from "@/lib/brand";
import { liveItems } from "@/lib/game/bank";
import { LANGUAGE_LIST } from "@/lib/game/languages";
import "./globals.css";

/* Anek (Ek Type, OFL) is one design drawn for every Indian script, so the ten languages and English look like one family.
   A browser fetches the file of a script only when a page shows it. */
const latin = Anek_Latin({ subsets: ["latin"], variable: "--latin" });
const bengali = Anek_Bangla({ subsets: ["bengali"], variable: "--bengali", preload: false });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--devanagari", preload: false });
const telugu = Anek_Telugu({ subsets: ["telugu"], variable: "--telugu", preload: false });
const tamil = Anek_Tamil({ subsets: ["tamil"], variable: "--tamil", preload: false });
const kannada = Anek_Kannada({ subsets: ["kannada"], variable: "--kannada", preload: false });
const gurmukhi = Anek_Gurmukhi({ subsets: ["gurmukhi"], variable: "--gurmukhi", preload: false });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], variable: "--gujarati", preload: false });
const malayalam = Anek_Malayalam({ subsets: ["malayalam"], variable: "--malayalam", preload: false });
const odia = Anek_Odia({ subsets: ["oriya"], variable: "--odia", preload: false });
/* The two signatures in the footer, and nothing else. */
const signature = Allura({ subsets: ["latin"], weight: "400", variable: "--signature", preload: false });

export const metadata: Metadata = { metadataBase: new URL("https://akshara.biditsadhukhan.in"), title: { default: APP_NAME, template: `%s · ${APP_NAME}` }, description: APP_ABOUT };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const READY = LANGUAGE_LIST.filter((l) => liveItems(l).length > 0);

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning className={[latin, bengali, devanagari, telugu, tamil, kannada, gurmukhi, gujarati, malayalam, odia, signature].map((f) => f.variable).join(" ")}>
    <head><script dangerouslySetInnerHTML={{ __html: EARLY }} /></head>
    <body><FirstRun ready={READY}>{children}<Foot /><Guide /></FirstRun></body></html>;
}
