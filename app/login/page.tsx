import type { Metadata } from "next";
import { Login } from "@/components/account/Login";
import "../game/game.css";

export const metadata: Metadata = { title: "Log in" };
export default function Page() { return <Login />; }
