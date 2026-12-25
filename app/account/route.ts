import { arrive, change, forgot, hasAccounts, join, logIn, logOut, who, type Player } from "@/lib/account";
import { hasDb } from "@/lib/game/db";
import { isLanguage } from "@/lib/game/languages";
import { cleanName } from "@/lib/game/player";
import { fail, guard, readJson } from "@/lib/server";

const answer = (player: Player | null, more = {}) => Response.json({ open: hasAccounts(), board: hasDb(), player, ...more }, { headers: { "Cache-Control": "no-store" } });

/** Who is logged in here. */
export async function GET(req: Request) { return guard(req, "who") ?? answer(await who()); }

export async function POST(req: Request) {
  const no = guard(req, "account");
  if (no) return no;
  if (!hasAccounts()) return fail("closed", 503);
  const b = await readJson(req), text = (k: string) => (typeof b?.[k] === "string" ? b[k] as string : "");
  const email = text("email").trim().toLowerCase(), password = text("password"), language = b?.language, home = `${new URL(req.headers.get("origin")!).origin}/login`;
  const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length < 255, pass = password.length >= 8 && password.length <= 72;
  try {
    switch (b?.do) {
      case "join":
        if (!isLanguage(language)) return fail("no_language", 400);
        if (!mail) return fail("bad_email", 400);
        if (!pass) return fail("weak_password", 400);
        { const p = await join(email, password, language, home); return answer(p, { confirm: !p }); }
      case "in":
        if (!isLanguage(language)) return fail("no_language", 400);
        if (!mail || !password || password.length > 72) return fail("wrong_login", 400);
        return answer(await logIn(email, password, language));
      case "arrive": return answer(await arrive(text("token").slice(0, 200)));
      case "name": { const nickname = cleanName(b.nickname); return nickname.length < 2 ? fail("bad_name", 400) : answer(await change({ nickname })); }
      case "password": return pass ? answer(await change({ password })) : fail("weak_password", 400);
      case "forgot": if (!mail) return fail("bad_email", 400); await forgot(email, home); return answer(null);
      case "out": await logOut(); return answer(null);
      default: return fail("bad_request", 400);
    }
  } catch (e) {
    const why = (e as Error).message;
    return fail(why, why === "busy" ? 429 : why === "other" ? 502 : why === "closed" ? 503 : 400);
  }
}
