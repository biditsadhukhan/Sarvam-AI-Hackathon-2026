import type { Metadata } from "next";
import { Health } from "@/components/health/Health";
import "../game/game.css";
import "./health.css";

export const metadata: Metadata = { title: "Explain a prescription", description: "Photograph a prescription, check it, and let a voice explain it to the patient in their language." };
export default function Page() { return <Health />; }
