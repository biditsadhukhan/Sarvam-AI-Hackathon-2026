import "server-only";
import type { IncomingMessage } from "node:http";
import { get } from "node:https";
import { createGunzip } from "node:zlib";
import type { Repo } from "./link";
import { kindOf, type File } from "./graph";

/** How much is read before giving up: what comes over the wire, what it unpacks to, and what is kept. */
const WIRE = 40_000_000, OPEN = 250_000_000, KEEP = 9_000_000, FILE = 300_000, FILES = 2500, WAIT_MS = 25_000;
/** Folders that hold other people's code, or code made by a machine. */
const SKIP = /(?:^|\/)(?:node_modules|vendor|third_party|dist|build|out|target|coverage|__pycache__|\.git|\.next|\.venv|venv|site-packages|Pods|\.yarn|\.idea|\.vscode|migrations|__snapshots__|fixtures)\//;
const MADE = /(?:\.min\.(?:js|css)|\.bundle\.js|\.map|-lock\.json|\.lock|\.snap|\.d\.ts|\.pb\.go|_pb2\.py|\.g\.dart|\.generated\.\w+)$/;

const archive = ({ host, name }: Repo) => (host === "github" ? `https://codeload.github.com/${name}/tar.gz/HEAD` : `https://gitlab.com/api/v4/projects/${encodeURIComponent(name)}/repository/archive.tar.gz`);
const field = (head: Buffer, from: number, length: number) => { const raw = head.subarray(from, from + length), end = raw.indexOf(0); return raw.subarray(0, end < 0 ? length : end).toString("utf8"); };

/** Every file of a repository that a person would read, from one download. Nothing is written to disk and nothing in it is run. */
async function download(repo: Repo): Promise<File[]> {
  // Not `fetch`: it says that it runs in a web page, and GitLab gives archives to programs only. A redirect is not followed, so no other host is ever asked.
  const source = await new Promise<IncomingMessage>((done, no) => { get(archive(repo), { headers: { "User-Agent": "code-reader" }, signal: AbortSignal.timeout(WAIT_MS) }, done).on("error", (e) => no(new Error(e.name === "AbortError" ? "too_big" : "offline_repo"))); });
  if (source.statusCode !== 200 || !/gzip|octet-stream|x-tar/.test(source.headers["content-type"] ?? "")) { source.destroy(); throw new Error(source.statusCode === 429 ? "busy" : "no_repo"); } // a private one sends an error or its login page
  const files: File[] = [];
  let wire = 0, open = 0, kept = 0, rest: Buffer = Buffer.alloc(0), long = "";
  /** The file being read: how much is still to come, with its padding. */
  let now: { path: string; size: number; left: number; parts: Buffer[] | null; long: boolean } | null = null;
  const gunzip = createGunzip();
  source.on("data", (x: Buffer) => { wire += x.length; if (wire > WIRE) gunzip.destroy(new Error("too_big")); });
  source.on("error", (e) => gunzip.destroy(e));
  source.pipe(gunzip);
  try {
    for await (const chunk of gunzip as AsyncIterable<Buffer>) {
      if ((open += chunk.length) > OPEN) throw new Error("too_big");
      rest = rest.length ? Buffer.concat([rest, chunk]) : chunk;
      for (;;) {
        if (!now) {
          if (rest.length < 512) break;
          const head = rest.subarray(0, 512); rest = rest.subarray(512);
          if (head[0] === 0) continue; // the end is a run of empty blocks
          const size = parseInt(field(head, 124, 12).trim() || "0", 8) || 0, type = String.fromCharCode(head[156]);
          const full = long || [field(head, 345, 155), field(head, 0, 100)].filter(Boolean).join("/"), path = full.slice(full.indexOf("/") + 1);
          const isLong = type === "x" || type === "L"; // a name that did not fit comes as a file of its own, ahead
          if (!isLong) long = "";
          const want = isLong ? size < 10_000 : (type === "0" || type === "\0") && !!path && !!kindOf(path) && !SKIP.test(`/${path}`) && !MADE.test(path) && size > 0 && size <= FILE && kept + size <= KEEP && files.length < FILES;
          now = { path, size, left: size + ((512 - (size % 512)) % 512), parts: want ? [] : null, long: isLong };
        }
        const got = rest.subarray(0, now.left);
        now.parts?.push(got); now.left -= got.length; rest = rest.subarray(got.length);
        if (now.left) break;
        if (now.parts) {
          const body = Buffer.concat(now.parts).subarray(0, now.size);
          if (now.long) { const s = body.toString("utf8"); long = s.match(/(?:^|\n)\d+ path=([^\n]+)/)?.[1] ?? (s.includes("=") ? "" : s.replace(/\0+$/, "")); }
          else if (!body.includes(0)) { kept += body.length; files.push({ path: now.path, text: body.toString("utf8").replace(/\r\n?/g, "\n") }); }
        }
        now = null;
      }
    }
  } catch (e) { throw new Error(/too_big/.test((e as Error).message) ? "too_big" : "no_repo"); }
  finally { source.destroy(); gunzip.destroy(); }
  if (!files.some((f) => kindOf(f.path) !== "text")) throw new Error("no_code");
  return files;
}

const KEPT_MS = 15 * 60_000, MOST = 6;
const had = new Map<string, { until: number; files: Promise<File[]> }>();
/** The files, kept in memory for a while so that a question does not fetch them all again. */
export function filesOf(repo: Repo): Promise<File[]> {
  const key = `${repo.host}/${repo.name.toLowerCase()}`, now = Date.now(), old = had.get(key);
  if (old && old.until > now) { had.delete(key); had.set(key, old); return old.files; }
  const files = download(repo);
  files.catch(() => had.delete(key));
  had.set(key, { until: now + KEPT_MS, files });
  if (had.size > MOST) had.delete(had.keys().next().value!);
  return files;
}
