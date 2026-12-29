import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { Ask, Done } from "@/lib/explain/link";
import { flat } from "@/lib/explain/link";
import { inEnglish } from "@/lib/explain/listener";
import { LANGUAGES } from "@/lib/game/languages";
import { fill, loadMessages } from "@/lib/messages";
import { opening } from "./course";
import { judge } from "./judge";

/**
 * A real phone call, for someone without a smartphone, through Sarvam's Voice Agents. It costs money and rings a stranger's phone when it is misused, so it is off until the owner has set up an agent and
 * a number (docs/phone.md), and even then only someone with the owner's code can start one. The agent's instructions are in docs/phone.md; what it says first is made here, from the approved lines.
 */
const API = "https://apps.sarvam.ai/api";
type Setup = { key: string; org: string; workspace: string; app: string; version: number; connection: string; number: string; code: string };
export function setup(env: Record<string, string | undefined> = process.env): Setup | null {
  const key = env.SARVAM_CALL_KEY?.trim() ?? "", code = env.CALL_CODE?.trim() ?? "", agent = env.SARVAM_CALL_AGENT?.trim().split("/") ?? [], from = env.SARVAM_CALL_FROM?.trim().split("/") ?? [];
  const [org, workspace, app, version] = agent, [connection, number] = from;
  if (!key || code.length < 12 || agent.length !== 4 || from.length !== 2 || !/^\d+$/.test(version) || ![org, workspace, app, connection, number].every((x) => /^\+?\w[\w.:-]*$/.test(x))) return null; // a short code could be guessed
  return { key, code, org, workspace, app, version: Number(version), connection, number };
}
export const canCall = () => !!setup() && !!process.env.SARVAM_API_KEY;
const digest = (s: string) => createHash("sha256").update(s).digest();
export const rightCode = (given: unknown) => { const s = setup(); return !!s && typeof given === "string" && timingSafeEqual(digest(given.trim()), digest(s.code)); };
/** Indian mobile numbers only. */
export const mobile = (n: string | null): n is string => !!n && /^91[6-9]\d{9}$/.test(n);
/** Nobody is rung early in the morning or at night, whatever the clock of the sender says. */
export const decent = (now = new Date()) => { const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(now)); return h >= 9 && h < 20; };

async function call(path: string, s: Setup, body?: object) {
  const res = await fetch(API + path, { method: body ? "POST" : "GET", headers: { "X-API-Key": s.key, ...(body && { "Content-Type": "application/json" }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000), cache: "no-store" });
  if (!res.ok) { console.error("sarvam call", res.status); throw new Error(`sarvam ${res.status}`); } // the body can hold the number that was rung
  return res.json();
}

/** The request for one call. The whole first turn is the approved text, word for word; the model only comes in when it answers. */
export async function callOf(ask: Ask, to: string, s: Setup) {
  const messages = await loadMessages(ask.language).catch(() => ({} as Awaited<ReturnType<typeof loadMessages>>));
  const first = opening(ask.points).map((l) => ("point" in l ? l.point : fill(messages[l.text] ?? l.text, { from: ask.from }))).join(" ");
  return {
    app_config: { app_id: s.app, app_version: s.version, connection_config: { connection_id: s.connection, agent_phone_number: s.number },
      agent_variables: { from_name: ask.from, points: ask.points.map((p, i) => `${i + 1}. ${p}`).join("\n") },
      app_overrides: { initial_bot_message: first, initial_language_name: LANGUAGES[ask.language].en } },
    user_config: { user_phone_number: `+${to}` },
  };
}
export async function dial(ask: Ask, to: string): Promise<string> {
  const s = setup()!, out = await call(`/outbounds/v1/orgs/${s.org}/workspaces/${s.workspace}/outbounds`, s, await callOf(ask, to, s));
  if (typeof out.attempt_id !== "string") throw new Error("no attempt");
  return out.attempt_id;
}

type Attempt = { attempt_id: string | null; interaction_id: string | null; connectivity_status: string | null; end_datetime: string | null };
type Message = { role: "assistant" | "user"; content: string };
/** What the person said, from the transcript: everything, and what came before the agent explained anything again. */
export function answers(messages: Message[]): { first: string; all: string } {
  const from = messages.findIndex((m) => m.role === "user"), again = messages.findIndex((m, i) => i > from && m.role === "assistant");
  const said = (some: Message[]) => flat(some.filter((m) => m.role === "user").map((m) => m.content).join(" "));
  return { first: from < 0 ? "" : said(messages.slice(from, again < 0 ? undefined : again)), all: said(messages) };
}
/** How a call went. Sarvam keeps answers to this for a minute, so there is no use in asking more often. */
export async function outcome(ask: Ask, id: string, now = Date.now()): Promise<{ state: "waiting" | "missed" } | { state: "done"; done: Done }> {
  const s = setup()!, base = `/analytics/v1/${s.org}/${s.workspace}/${s.app}`, day = (ms: number) => encodeURIComponent(new Date(ms).toISOString());
  const { items } = await call(`${base}/attempts?start_datetime=${day(now - 7_200_000)}&end_datetime=${day(now + 60_000)}&sort_by=attempted_at&sort_order=desc&limit=200`, s) as { items?: Attempt[] }, it = items?.find((x) => x.attempt_id === id);
  if (!it?.connectivity_status) return { state: "waiting" };
  if (it.connectivity_status !== "connected") return { state: "missed" };
  if (!it.end_datetime || !it.interaction_id) return { state: "waiting" };
  const { messages } = await call(`${base}/transcripts/${it.interaction_id}`, s) as { messages?: Message[] };
  if (!messages?.length) return { state: "waiting" };
  const { first, all } = answers(messages), none = ask.points.map(() => false);
  if (!all) return { state: "missed" };
  const [one, whole, english] = await Promise.all([judge(ask.points, first, ask.language, null), judge(ask.points, all, ask.language, null), inEnglish(all)]);
  return { state: "done", done: { ...ask, first: first ? one.got : none, got: whole.got.map((g, i) => g || one.got[i]), said: all.slice(0, 600), asked: whole.asked, english: english?.slice(0, 600) ?? null } };
}
