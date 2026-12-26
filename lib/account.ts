import "server-only";
import { cookies } from "next/headers";
import { isLanguage, type Language } from "@/lib/game/languages";
import { cleanName, isId } from "@/lib/game/player";

/**
 * Accounts, kept by Supabase. Without its two settings the app works as before and nobody can log in.
 * The browser never sees a token: they are in cookies that only this server reads.
 */
const url = () => process.env.SUPABASE_URL?.replace(/\/+$/, ""), key = () => process.env.SUPABASE_PUBLISHABLE_KEY;
export const hasAccounts = () => !!url() && !!key();
const ACCESS = "akshara-access", REFRESH = "akshara-refresh", MONTH = 30 * 86_400;

export type Player = { id: string; email: string; /** Empty until they have chosen one. */ nickname: string; language: Language | null };
type User = { id?: string; email?: string; user_metadata?: { nickname?: unknown; language?: unknown } };
type Session = { access_token?: string; refresh_token?: string; expires_in?: number; user?: User };

/** Anyone can write their own user_metadata straight to Supabase, so it is cleaned every time it is read. */
const player = (u?: User): Player | null => (isId(u?.id) ? { id: u!.id!, email: String(u!.email ?? ""), nickname: cleanName(u!.user_metadata?.nickname), language: isLanguage(u!.user_metadata?.language) ? u!.user_metadata!.language as Language : null } : null);

/** Supabase's own codes for what a person can put right. Anything else is "other". */
const SAID: Record<string, string> = {
  invalid_credentials: "wrong_login", user_already_exists: "has_account", email_exists: "has_account", weak_password: "weak_password", same_password: "same_password", email_not_confirmed: "confirm_email",
  email_address_invalid: "bad_email", validation_failed: "bad_email", over_email_send_rate_limit: "busy", over_request_rate_limit: "busy", email_address_not_authorized: "bad_email", signup_disabled: "closed", email_provider_disabled: "closed",
};
async function auth<T>(path: string, method: string, body?: object, token?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${url()}/auth/v1${path}`, { method, cache: "no-store", signal: AbortSignal.timeout(10_000),
      headers: { apikey: key()!, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
  } catch { throw new Error("other"); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(out.error_code ?? out.code ?? "");
    console.error("account", path.split("?")[0], res.status, code); // never the email or the token
    throw new Error(res.status === 401 || res.status === 403 ? SAID[code] ?? "signed_out" : SAID[code] ?? "other");
  }
  return out;
}

async function keep(s: Session) {
  const jar = await cookies(), safe = { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" } as const;
  jar.set(ACCESS, s.access_token!, { ...safe, maxAge: Math.max(60, (s.expires_in ?? 3600) - 30) });
  jar.set(REFRESH, s.refresh_token!, { ...safe, maxAge: MONTH });
}
async function drop() { const jar = await cookies(); jar.delete(ACCESS); jar.delete(REFRESH); }

/** The tokens of this visit, renewed when they have run out. */
async function token() {
  const jar = await cookies(), access = jar.get(ACCESS)?.value;
  if (access) return access;
  const refresh_token = jar.get(REFRESH)?.value;
  if (!refresh_token) return null;
  try {
    const s = await auth<Session>("/token?grant_type=refresh_token", "POST", { refresh_token });
    await keep(s);
    return s.access_token!;
  } catch (e) { if ((e as Error).message !== "other") await drop(); return null; } // Supabase being away does not log anyone out
}

/** Who is asking, or null. Supabase is asked each time, so a closed account stops working at once. */
export async function who(): Promise<Player | null> {
  if (!hasAccounts()) return null;
  const t = await token();
  if (!t) return null;
  try { return player(await auth<User>("/user", "GET", undefined, t)); } catch (e) { if ((e as Error).message === "signed_out") await drop(); return null; }
}

/** Null when Supabase first wants the email confirmed. `home` is where the link in that email leads. */
export async function join(email: string, password: string, language: Language, home: string) {
  const s = await auth<Session>(`/signup?redirect_to=${encodeURIComponent(home)}`, "POST", { email, password, data: { language } });
  if (!s.access_token) return null;
  await keep(s);
  return player(s.user);
}
export async function logIn(email: string, password: string, language: Language) {
  const s = await auth<Session>("/token?grant_type=password", "POST", { email, password });
  await keep(s);
  const p = player(s.user);
  return p && p.language !== language ? change({ language }, s.access_token!) : p;
}
/** Takes over the tokens that a link in an email brings. */
export async function arrive(refresh_token: string) {
  const s = await auth<Session>("/token?grant_type=refresh_token", "POST", { refresh_token });
  await keep(s);
  return player(s.user);
}
export async function change(data: { nickname?: string; language?: Language; password?: string }, access?: string) {
  const t = access ?? await token();
  if (!t) throw new Error("signed_out");
  const { password, ...own } = data;
  return player(await auth<User>("/user", "PUT", { ...(password ? { password } : {}), ...(Object.keys(own).length ? { data: own } : {}) }, t));
}
export const forgot = (email: string, home: string) => auth(`/recover?redirect_to=${encodeURIComponent(home)}`, "POST", { email });
export async function logOut() {
  const t = await token().catch(() => null);
  if (t) await auth("/logout?scope=local", "POST", {}, t).catch(() => {});
  await drop();
}
