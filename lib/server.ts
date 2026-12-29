import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { isId } from "@/lib/game/player";
import { VISITOR } from "@/lib/visitor";

const API = "https://api.sarvam.ai";
const MINUTE = 60_000;
/** The waits before asking again, unless a caller has more patience. */
const BUSY_MS = [1_000, 3_000];
/** Per browser in ten minutes, and for everyone on this server instance in a day. */
const LIMITS = { listen: [12, 300], page: [20, 400], speak: [80, 1200], attempt: [60, 2000], mirror: [40, 1000], explain: [40, 1000], talk: [150, 2000], back: [20, 600], heard: [60, 1500], agent: [150, 4000], ready: [60, 1000], dial: [10, 60], dialled: [200, 2000], clear: [8, 250], note: [12, 200], read: [30, 600], same: [20, 400], voice: [12, 200], say: [90, 2000], board: [120, 20000], who: [300, 40000], account: [40, 3000], challenge: [30, 800], rx: [15, 300], tell: [120, 3000], answer: [60, 1500], story: [20, 400], perform: [90, 900], ask: [40, 1500], guide: [80, 3000], connector: [120, 1500], repo: [40, 1000], code: [200, 4000] } as const;
/** How many busy browsers may share one address, such as a clinic, a classroom or a hall on one Wi-Fi. */
const ROOM = 10;
const hits = new Map<string, { n: number; until: number }>();

export const fail = (error: string, status: number) => Response.json({ error }, { status });

function over(key: string, max: number, ms: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + ms }); return false; }
  return ++h.n > max;
}

/** The browser's own number, given by proxy.ts. Those without one share an allowance. */
const visitor = (req: Request) => { const id = new RegExp(`(?:^|;\\s*)${VISITOR}=([^;]*)`).exec(req.headers.get("cookie") ?? "")?.[1]; return isId(id) ? id : "none"; };

/** Refuses calls from other sites and scripts, and slows down heavy use. Returns a Response to send, or null. */
export function guard(req: Request, route: keyof typeof LIMITS) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  let same = false;
  try { same = !!origin && new URL(origin).host === host; } catch {}
  if (req.method === "GET") same = true; // browsers send no Origin with these, and they change nothing
  if (!same || (req.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return fail("forbidden", 403);
  if (route !== "board" && route !== "who" && route !== "account" && !process.env.SARVAM_API_KEY) return fail("no_key", 503);
  const ip = req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-real-ip") ?? "local";
  const [each, all] = LIMITS[route];
  // The number is easy to throw away, so the address has a limit too, and one address can never use up the whole day at once.
  // Logging in is counted by address alone: a new number must not buy more guesses at a password.
  const room = route === "account" ? each : Math.min(each * ROOM, Math.floor(all / 2));
  if (over(`${route}:${ip}`, room, 10 * MINUTE) || over(`${route}:${ip}:${visitor(req)}`, each, 10 * MINUTE) || over(`${route}:all`, all, 1440 * MINUTE)) return fail("busy", 429);
  return null;
}

const digest = (s: string) => createHash("sha256").update(s).digest();
/** For the connector, which another server calls: a shared key takes the place of the same-site check. Returns a Response to send, or null. */
export function guardKey(req: Request) {
  const key = process.env.CONNECTOR_KEY?.trim() ?? "";
  if (key.length < 24 || !process.env.SARVAM_API_KEY) return fail("not_set_up", 503); // a short key could be guessed
  const given = /^Bearer\s+(\S+)\s*$/i.exec(req.headers.get("authorization") ?? "")?.[1] ?? "";
  if (timingSafeEqual(digest(given), digest(key))) return null;
  return Response.json({ error: "unauthorized" }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
}
/** Counts one use of a connector tool. Everyone with the key shares one allowance. */
export const overConnector = () => over("connector:key", LIMITS.connector[0], 10 * MINUTE) || over("connector:all", LIMITS.connector[1], 1440 * MINUTE);

/** Reads a request body but gives up as soon as it is larger than allowed. */
export async function readBody(req: Request, max: number) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); return null; }
    parts.push(value);
  }
  return Buffer.concat(parts);
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const v = JSON.parse((await readBody(req, 8000))?.toString("utf8") ?? "");
    return v && typeof v === "object" ? v : null;
  } catch { return null; }
}

/** Without a body it is a GET. `busyMs`: how long to wait, each time, before asking again when Sarvam says it had too many calls this minute. */
export async function sarvam(path: string, body: FormData | object | null, waitMs = 20_000, busyMs = BUSY_MS) {
  const form = body instanceof FormData;
  const send = () => fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY!, ...(form || !body ? {} : { "Content-Type": "application/json" }) },
    body: form ? body : body && JSON.stringify(body),
    signal: AbortSignal.timeout(waitMs),
  });
  let res = await send();
  for (const pause of busyMs) {
    if (res.status !== 429) break;
    await new Promise((r) => setTimeout(r, pause * (.75 + Math.random() * .5)));
    res = await send();
  }
  if (!res.ok) {
    // The body can repeat what the parent said, so only the status is logged.
    console.error("sarvam", path, res.status);
    throw new Error(`sarvam ${res.status}`);
  }
  return res.json();
}
