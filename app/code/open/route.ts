import { planOf } from "@/lib/code/graph";
import { readLink } from "@/lib/code/link";
import { filesOf } from "@/lib/code/unpack";
import { fail, guard, readJson } from "@/lib/server";

export const maxDuration = 60;

/** The link of a public project → its files as a map. The project is read into memory, never stored or run. */
export async function POST(req: Request) {
  const no = guard(req, "repo");
  if (no) return no;
  const repo = readLink(String((await readJson(req))?.link ?? "").slice(0, 400));
  if (!repo) return fail("bad_link", 400);
  try { return Response.json({ repo, plan: planOf(await filesOf(repo)) }); }
  catch (e) { const m = (e as Error).message; return m === "busy" ? fail("busy", 429) : m === "too_big" || m === "no_code" ? fail(m, 422) : m === "no_repo" ? fail(m, 404) : fail("other", 502); }
}
