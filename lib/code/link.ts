/** Where a public repository is. Only these two hosts are ever asked, and only by a name that has been checked. */
export type Repo = { host: "github" | "gitlab"; name: string };
const PART = "[A-Za-z0-9_](?:[A-Za-z0-9_.-]{0,99})";

/** Reads what people paste: an address with or without https, to the repository or to a page in it. */
export function readLink(text: string): Repo | null {
  const s = text.trim().replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").replace(/^git@(github|gitlab)\.com:/i, "$1.com/").replace(/[?#].*$/, "").replace(/\/+$/, "");
  const hub = s.match(new RegExp(`^github\\.com/(${PART})/(${PART})(?:/|$)`, "i"));
  if (hub) return clean("github", `${hub[1]}/${hub[2]}`);
  const lab = s.match(new RegExp(`^gitlab\\.com/(${PART}(?:/${PART}){1,4})(?:/-(?:/.*)?)?$`, "i")); // groups can lie in groups; "/-/" starts a page in it
  return lab ? clean("gitlab", lab[1]) : null;
}
function clean(host: Repo["host"], path: string): Repo | null {
  const name = path.replace(/\.git$/i, "");
  return name.split("/").every((p) => p && !/^\.+$/.test(p) && !p.includes("..")) ? { host, name } : null;
}
export const linkOf = ({ host, name }: Repo) => `https://${host}.com/${name}`;
/** The page of a file on the site itself, at one line. */
export const pageOf = (repo: Repo, path: string, line?: number) => `${linkOf(repo)}${repo.host === "gitlab" ? "/-" : ""}/blob/HEAD/${path.split("/").map(encodeURIComponent).join("/")}${line ? `#L${line}` : ""}`;
