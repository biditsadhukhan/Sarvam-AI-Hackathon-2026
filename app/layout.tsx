import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Anek_Devanagari, Tiro_Bangla, Tiro_Devanagari_Hindi } from "next/font/google";
import "./globals.css";

const body = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--body" });
const primer = Tiro_Bangla({ weight: "400", subsets: ["bengali", "latin"], variable: "--primer" });
// For the word game in Hindi. A browser fetches these only when a page shows Devanagari.
const bodyHi = Anek_Devanagari({ subsets: ["devanagari"], variable: "--body-hi", preload: false });
const primerHi = Tiro_Devanagari_Hindi({ weight: "400", subsets: ["devanagari"], variable: "--primer-hi", preload: false });

export const metadata: Metadata = {
  title: "বর্ণখাতা: একদিন, এক অক্ষর",
  description: "A Bengali letter a day for children of 3 to 5, made from what they did today.",
};
export const viewport: Viewport = { themeColor: "#f2b01e", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="bn" className={`${body.variable} ${primer.variable} ${bodyHi.variable} ${primerHi.variable}`}><body>{children}</body></html>;
}
