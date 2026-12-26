import { NextResponse } from "next/server";
import { VISITOR } from "@/lib/visitor";

/** Gives a new browser its number, so that people on one Wi-Fi do not use up each other's allowance (see `guard` in lib/server.ts). */
export function proxy() {
  const res = NextResponse.next();
  res.cookies.set(VISITOR, crypto.randomUUID(), { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: 86_400 });
  return res;
}
export const config = { matcher: [{ source: "/((?!_next|api|mcp|.*\\..*).*)", missing: [{ type: "cookie", key: "akshara-visitor" }] }] };
