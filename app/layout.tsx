import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Tiro_Bangla } from "next/font/google";
import "./globals.css";

const body = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--body" });
const primer = Tiro_Bangla({ weight: "400", subsets: ["bengali", "latin"], variable: "--primer" });

export const metadata: Metadata = {
  title: "বর্ণখাতা: একদিন, এক অক্ষর",
  description: "A Bengali letter a day for children of 3 to 5, made from what they did today.",
};
export const viewport: Viewport = { themeColor: "#f2b01e", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="bn" className={`${body.variable} ${primer.variable}`}><body>{children}</body></html>;
}
