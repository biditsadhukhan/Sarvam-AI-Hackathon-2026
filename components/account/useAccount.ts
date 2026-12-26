"use client";
import { useEffect, useSyncExternalStore } from "react";
import type { Player } from "@/lib/account";

/** `open` is false while no accounts are set up, and `board` while there is nowhere to keep scores. */
export type Account = { open: boolean; board: boolean; player: Player | null };
let now: Account | null = null, asked = false;
const listeners = new Set<() => void>();
const set = (a: Account) => { now = a; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Null until the server has said who this is. */
export function useAccount() {
  useEffect(() => {
    if (asked) return;
    asked = true;
    fetch("/account").then(async (r) => { if (!r.ok) throw 0; set(await r.json()); }).catch(() => { asked = false; if (!now) set({ open: false, board: false, player: null }); });
  }, []);
  return useSyncExternalStore(subscribe, () => now, () => null);
}

export async function account(what: string, fields: Record<string, string> = {}): Promise<Account & { confirm?: boolean }> {
  let res: Response;
  try { res = await fetch("/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: what, ...fields }) }); } catch { throw new Error("offline"); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "other");
  asked = true; set(out);
  return out;
}
