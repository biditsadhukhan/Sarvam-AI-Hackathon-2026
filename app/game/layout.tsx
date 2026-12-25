import { Tiro_Tamil, Tiro_Telugu } from "next/font/google";
import "./game.css";

// The Tiro family for the other scripts. A browser fetches these only when a page shows them.
const telugu = Tiro_Telugu({ weight: "400", subsets: ["telugu"], variable: "--primer-te", preload: false });
const tamil = Tiro_Tamil({ weight: "400", subsets: ["tamil"], variable: "--primer-ta", preload: false });

export default function Layout({ children }: { children: React.ReactNode }) { return <div className={`game ${telugu.variable} ${tamil.variable}`}>{children}</div>; }
