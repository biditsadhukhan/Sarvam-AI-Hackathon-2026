/** The code of a repository as a map: which file uses which, and the folders they make up. Read from the import lines, so nothing here is guessed by a model. */
export type File = { path: string; text: string };
export type Kind = "js" | "py" | "go" | "java" | "rust" | "c" | "php" | "ruby" | "dart" | "cs" | "swift" | "other" | "text";
const KINDS: [RegExp, Kind][] = [
  [/\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/i, "js"], [/\.pyw?$/i, "py"], [/\.go$/i, "go"], [/\.(?:java|kt|kts|scala|groovy)$/i, "java"], [/\.rs$/i, "rust"], [/\.(?:c|h|cc|cpp|cxx|hpp|hh|ino|m|mm)$/i, "c"],
  [/\.php$/i, "php"], [/\.rb$/i, "ruby"], [/\.dart$/i, "dart"], [/\.cs$/i, "cs"], [/\.swift$/i, "swift"],
  [/\.(?:html?|css|scss|less|sql|sh|bash|r|jl|lua|pl|ex|exs|clj|hs|elm|zig|sol|graphql|proto|tf)$/i, "other"],
  [/(?:^|\/)(?:readme[^/]*|package\.json|pyproject\.toml|requirements\.txt|go\.mod|cargo\.toml|pubspec\.yaml|composer\.json|gemfile|dockerfile|makefile|pom\.xml|build\.gradle(?:\.kts)?)$/i, "text"],
];
export const kindOf = (path: string): Kind | null => KINDS.find(([r]) => r.test(path))?.[1] ?? null;
const isTest = (path: string) => /(?:^|\/)(?:tests?|__tests__|specs?|e2e|testing|testdata|cypress)\/|(?:[._-](?:test|spec)\.\w+|_test\.\w+|(?:^|\/)test_[^/]+\.py|(?:^|\/)conftest\.py|Tests?\.(?:java|kt|cs|swift))$/i.test(path);

const all = (text: string, r: RegExp) => [...text.matchAll(r)].map((m) => m.slice(1).find(Boolean)!).filter(Boolean);
const JS = /(?:^|[\s;}])(?:import|export)\s[^;'"`]*?from\s*["']([^"'\n]+)["']|(?:^|[\s;}])import\s*["']([^"'\n]+)["']|(?:require|import)\(\s*["']([^"'\n]+)["']\s*\)/g;
const dir = (path: string) => path.slice(0, path.lastIndexOf("/") + 1);
function join(base: string, to: string) {
  const out = base.split("/").filter(Boolean);
  for (const p of to.split("/")) if (p === "..") { if (!out.length) return null; out.pop(); } else if (p && p !== ".") out.push(p);
  return out.join("/");
}

/** Finds the files that each file uses. Only files of the repository itself count, not the packages it installs. */
export function links(files: File[]): [number, number][] {
  const at = new Map(files.map((f, i) => [f.path, i])), out = new Set<string>(), edges: [number, number][] = [];
  const ends = new Map<string, number[]>(); // by the end of the path, for languages that name a file by its package
  files.forEach((f, i) => { const parts = f.path.replace(/\.\w+$/, "").split("/"); for (let n = 1; n <= Math.min(5, parts.length); n++) { const key = parts.slice(-n).join("/"); ends.set(key, [...(ends.get(key) ?? []), i]); } });
  const add = (from: number, to: number | undefined) => { if (to === undefined || to === from || out.has(`${from} ${to}`)) return; out.add(`${from} ${to}`); edges.push([from, to]); };
  /** Of the files whose path ends like this, the nearest one. */
  const near = (a: string, b: string) => { const x = a.split("/"), y = b.split("/"); let n = 0; while (n < x.length && x[n] === y[n]) n++; return n; };
  const tail = (key: string, from: number) => (ends.get(key) ?? []).filter((i) => i !== from && kindOf(files[i].path) === kindOf(files[from].path)).sort((a, b) => near(files[b].path, files[from].path) - near(files[a].path, files[from].path))[0];
  const crate = (path: string) => path.slice(0, path.lastIndexOf("src/") + 4);
  const JS_ENDS = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte", "/index.ts", "/index.tsx", "/index.js", "/index.jsx"];
  // Packages of the repository's own, by the name they are used with: "@acme/core" in JavaScript, grep_searcher in Rust.
  const packs = new Map<string, string>();
  for (const f of files) { const own = /(?:^|\/)package\.json$/.test(f.path) ? f.text.match(/^\s*"name"\s*:\s*"([^"]+)"/m)?.[1] : /(?:^|\/)cargo\.toml$/i.test(f.path) ? f.text.match(/^name\s*=\s*"([^"]+)"/m)?.[1].replace(/-/g, "_") : null; if (own) packs.set(own, dir(f.path)); }
  // A repository can hold several Go modules, one inside the other: an import belongs to the longest name it starts with.
  const mods = files.flatMap((f) => { const name = /(?:^|\/)go\.mod$/.test(f.path) && f.text.match(/^module\s+(\S+)/m)?.[1]; return name ? [{ name, home: dir(f.path) }] : []; }).sort((a, b) => b.name.length - a.name.length);
  const inDir = new Map<string, number>(); if (mods.length) files.forEach((f, i) => { if (/\.go$/.test(f.path) && !isTest(f.path) && !inDir.has(dir(f.path))) inDir.set(dir(f.path), i); });
  files.forEach((f, i) => {
    const kind = kindOf(f.path), here = dir(f.path);
    if (kind === "js") for (const to of all(f.text, JS)) {
      const bare = to.replace(/[?#].*$/, ""), bases = bare.startsWith(".") ? [join(here, bare)] : /^[@~#]\//.test(bare) ? ["", "src/", "app/"].map((b) => join(b, bare.slice(2))) : [];
      if (/^[@~#]\//.test(bare)) for (const n of here.split("/").keys()) bases.push(...["", "src/"].map((b) => join(here.split("/").slice(0, n).join("/"), b + bare.slice(2))));
      const pack = bases.length ? null : bare.match(/^((?:@[^/]+\/)?[^/]+)(?:\/(.+))?$/), home = pack && packs.get(pack[1]);
      if (home !== undefined && home !== null) bases.push(...(pack![2] ? [home + pack![2], `${home}src/${pack![2]}`] : [`${home}src/index`, `${home}index`]));
      add(i, bases.flatMap((b) => (b === null ? [] : JS_ENDS.flatMap((e) => [b + e, ...(e && /\.js$/.test(b) ? [b.replace(/\.js$/, "") + e] : [])]))).map((p) => at.get(p)).find((x) => x !== undefined));
    }
    if (kind === "py") for (const m of f.text.matchAll(/^[ \t]*(?:from\s+(\.*)([\w.]*)\s+import\s+(\([^)]*\)|[^\n#]+)|import\s+([^\n#]+))/gm)) {
      const names = (m[3] ?? "").replace(/[()\s]/g, " ").split(",").map((x) => x.trim().split(" ")[0]).filter(Boolean), base = m[1] ? join(here, "../".repeat(m[1].length - 1) || ".") : "";
      const mods = m[4] ? m[4].split(",").map((x) => x.trim().split(" ")[0]) : [m[2]];
      for (const name of mods) { const p = name.replace(/\./g, "/");
        const find = (x: string) => (m[1] ? at.get(`${base ? `${base}/` : ""}${x}.py`) ?? at.get(`${base ? `${base}/` : ""}${x}/__init__.py`) : at.get(`${x}.py`) ?? at.get(`src/${x}.py`) ?? at.get(`${x}/__init__.py`) ?? at.get(`src/${x}/__init__.py`) ?? at.get(`${here}${x}.py`) ?? (x.includes("/") ? tail(x, i) : undefined));
        const subs = names.map((n) => find(p ? `${p}/${n}` : n)).filter((x) => x !== undefined);
        if (subs.length) subs.forEach((x) => add(i, x)); else if (p) add(i, find(p)); }
    }
    if (kind === "go") for (const to of all(f.text, /"([^"\s]+)"/g)) { const m = mods.find((x) => to === x.name || to.startsWith(`${x.name}/`)); if (m) add(i, inDir.get(to === m.name ? m.home : `${m.home}${to.slice(m.name.length + 1)}/`)); }
    if (kind === "java") for (const to of all(f.text, /^\s*import\s+(?:static\s+)?([\w.]+)/gm)) { const p = to.split("."); add(i, tail(p.slice(-3).join("/"), i) ?? tail(p.slice(-4, -1).join("/"), i)); }
    if (kind === "rust") for (const to of [...all(f.text, /^\s*(?:pub\s+)?mod\s+(\w+)\s*;/gm), ...all(f.text, /\buse\s+(?:crate|super|self)::([\w:]+)/g)]) { const p = to.split("::"); for (let n = p.length; n; n--) { const x = [tail(p.slice(0, n).join("/"), i), tail(`${p.slice(0, n).join("/")}/mod`, i)].find((y) => y !== undefined && crate(files[y].path) === crate(f.path)); if (x !== undefined) { add(i, x); break; } } }
    if (kind === "rust") for (const to of all(f.text, /^\s*(?:pub\s+)?use\s+(\w+)::/gm)) { const home = packs.get(to); if (home !== undefined) add(i, at.get(`${home}src/lib.rs`)); }
    if (kind === "c") for (const to of all(f.text, /^\s*#\s*include\s+"([^"]+)"/gm)) add(i, at.get(join(here, to) ?? "") ?? at.get(to) ?? at.get(`include/${to}`) ?? files.flatMap((x, n) => (x.path.endsWith(`/${to}`) ? [n] : []))[0]);
    if (kind === "php") for (const to of all(f.text, /^\s*use\s+([\w\\]+)|(?:require|include)(?:_once)?\s*\(?[^;'"]*['"]\/?([^'"]+\.php)['"]/gm)) add(i, to.endsWith(".php") ? at.get(join(here, to) ?? "") ?? at.get(to) : tail(to.split("\\").slice(-2).join("/"), i));
    if (kind === "ruby") for (const m of f.text.matchAll(/^\s*require(_relative)?\s+["']([^"']+)["']/gm)) add(i, m[1] ? at.get(`${join(here, m[2])}.rb`) : at.get(`lib/${m[2]}.rb`));
    if (kind === "dart") for (const to of all(f.text, /^\s*(?:import|export|part)\s+["']([^"']+)["']/gm)) add(i, to.startsWith("package:") ? at.get(`lib/${to.slice(to.indexOf("/") + 1)}`) : at.get(join(here, to) ?? ""));
    if (/\.html?$/i.test(f.path)) for (const to of all(f.text, /(?:src|href)=["']\.?\/?([^"'#?:]+\.(?:js|css))["']/g)) add(i, at.get(join(here, to) ?? ""));
  });
  // C#, Swift, Java and Kotlin see the types of their own package without an import, so there a type that is named is a file that is used.
  const types = new Map<string, number>(), named = (f: File) => ["cs", "swift", "java"].includes(kindOf(f.path)!);
  files.forEach((f, i) => { if (named(f) && !isTest(f.path)) for (const x of all(f.text, /\b(?:class|struct|interface|enum|protocol|record|object)\s+([A-Z]\w{2,})/g)) if (!types.has(`${kindOf(f.path)} ${x}`)) types.set(`${kindOf(f.path)} ${x}`, i); });
  if (types.size) files.forEach((f, i) => { if (named(f)) for (const x of new Set(all(f.text, /\b([A-Z]\w{2,})\b/g))) add(i, types.get(`${kindOf(f.path)} ${x}`)); });
  // The files of one Go folder see each other's functions and types without an import too.
  const own = new Map<string, number>(), plain = files.map((f) => (kindOf(f.path) === "go" ? f.text.replace(/\/\/.*$/gm, "") : ""));
  plain.forEach((text, i) => { if (text && !isTest(files[i].path)) { const here = dir(files[i].path); for (const x of all(text, /^func\s+([A-Za-z]\w{2,})\s*[([]/gm)) if (x !== "init" && x !== "main") own.set(`${here} ${x}(`, i); for (const x of all(text, /^(?:type\s+|\t)([A-Za-z]\w{2,})\s+(?:struct|interface|func)\b/gm)) own.set(`${here} ${x}`, i); } });
  if (own.size) plain.forEach((text, i) => { const here = dir(files[i].path); if (text) for (const x of new Set([...all(text, /(?<![\w.])([A-Za-z]\w{2,}\()/g), ...all(text, /(?<![\w.])([A-Za-z]\w{2,})(?![\w(:])/g)])) add(i, own.get(`${here} ${x}`)); });
  return edges;
}

export type Part = { /** The folder, or the file, or "" for what is left over. */ name: string; files: number[] };
export type Leaf = { path: string; lines: number; test?: true; uses: number[]; usedBy: number[] };
export type Plan = { files: Leaf[]; parts: Part[]; /** From part to part, and how many files do it. */ flows: [number, number, number][]; /** The parts from the ones that start things to the ones that everything rests on. */ rows: number[][] };
const MOST_PARTS = 9, ENOUGH = 6;
/** Beside the program itself: left off the map, unless there is hardly anything else. */
const ASIDE = /^(?:\.[^/]+|docs?|examples?|samples?|demos?|benchmarks?|website|flow-typed)\//i;

/** Cuts the code into a handful of parts that fit on one screen: folders, opened up while there are few, or single files where there are no folders. */
function partsOf(files: File[], degree: number[]): Part[] {
  const all = files.flatMap((f, i) => (kindOf(f.path) !== "text" ? [i] : [])), code = all.filter((i) => !isTest(files[i].path)), core = code.filter((i) => !ASIDE.test(files[i].path)), first = core.length > 2 && (core.length > code.length * .2 || files.some((f) => !f.path.includes("/") && /package\.json$|\.toml$|\.mod$/i.test(f.path))) ? core : code.length ? code : all;
  // A small project is shown file by file.
  if (first.length < MOST_PARTS) return [...first].sort((a, b) => degree[b] - degree[a]).map((i) => ({ name: files[i].path, files: [i] }));
  let parts: Part[] = [{ name: "", files: first }];
  const under = (path: string, name: string) => { const rest = name ? path.slice(name.length + 1) : path, cut = rest.indexOf("/"); return cut < 0 ? null : (name ? `${name}/` : "") + rest.slice(0, cut); };
  const single = (p: Part) => p.files.length === 1 && files[p.files[0]].path === p.name;
  /** What is left of a folder that has been opened. Only its files can be shown one by one. */
  const opened = new Set<Part>();
  for (const done = new Set<Part>(); parts.length < MOST_PARTS;) {
    const big = parts.filter((p) => !single(p) && !done.has(p) && (parts.length < ENOUGH || p.files.length > first.length * .4)).sort((a, b) => b.files.length - a.files.length)[0];
    if (!big) break;
    const inside = new Map<string, number[]>(), room = MOST_PARTS - parts.length;
    for (const i of big.files) { const key = opened.has(big) ? null : under(files[i].path, big.name); if (key) inside.set(key, [...(inside.get(key) ?? []), i]); }
    if (inside.size === 1 && [...inside.values()][0].length === big.files.length) { const [[name, list]] = inside; parts = parts.map((p) => (p === big ? { name, files: list } : p)); continue; } // nothing but one folder
    let next: Part[] = [...inside].map(([name, files]) => ({ name, files })).sort((a, b) => b.files.length - a.files.length).filter((p, n) => n < room && (p.files.length > 2 || inside.size + 1 < room));
    // No folder left to open: the files themselves, the ones most in use first. That is only worth it while there is little else on the map.
    if (!inside.size && parts.length < 4 && big.files.length > 3 && big.files.some((i) => degree[i])) next = [...big.files].sort((a, b) => degree[b] - degree[a]).slice(0, big.files.length <= room + 1 ? big.files.length : room).map((i) => ({ name: files[i].path, files: [i] }));
    const left: Part = { name: big.name, files: big.files.filter((i) => !next.some((p) => p.files.includes(i))) };
    if (inside.size) opened.add(left); else done.add(left);
    parts = parts.flatMap((p) => (p === big ? [...next, ...(left.files.length ? [left] : [])] : [p]));
  }
  return parts.map((p) => ({ ...p, files: [...p.files].sort((a, b) => degree[b] - degree[a]) }));
}

/** Which part comes above which. Parts that use many and are used by few start things, so they go first; an arrow back up is drawn, but moves nothing. */
function rowsOf(count: number, flows: [number, number, number][]): number[][] {
  const left = new Set(Array.from({ length: count }, (_, i) => i)), order: number[] = [];
  while (left.size) {
    const score = (p: number) => flows.reduce((n, [a, b, w]) => n + (a === p && left.has(b) ? w : b === p && left.has(a) ? -w : 0), 0);
    const next = [...left].sort((a, b) => score(b) - score(a) || a - b)[0];
    order.push(next); left.delete(next);
  }
  const place = new Map(order.map((p, i) => [p, i])), level = new Array<number>(count).fill(0);
  for (const p of order) for (const [a, b] of flows) if (a === p && place.get(b)! > place.get(a)!) level[b] = Math.max(level[b], level[a] + 1);
  const deep = Math.max(...level, 0), rows: number[][] = [], alone = (p: number) => !flows.some(([a, b]) => a === p || b === p);
  for (const p of order) { const row = alone(p) ? 99 : deep > 4 ? Math.round((level[p] * 4) / deep) : level[p]; (rows[row] ??= []).push(p); }
  return rows.filter(Boolean);
}

export function planOf(files: File[]): Plan {
  const edges = links(files), leaves: Leaf[] = files.map((f) => ({ path: f.path, lines: f.text.replace(/\n$/, "").split("\n").length, ...(isTest(f.path) && { test: true as const }), uses: [], usedBy: [] }));
  for (const [a, b] of edges) { leaves[a].uses.push(b); leaves[b].usedBy.push(a); }
  const parts = partsOf(files, leaves.map((l) => l.uses.length + 2 * l.usedBy.filter((i) => !leaves[i].test).length)), home = new Map(parts.flatMap((p, n) => p.files.map((i) => [i, n] as const))), many = new Map<string, number>();
  for (const [a, b] of edges) { const x = home.get(a), y = home.get(b); if (x !== undefined && y !== undefined && x !== y) many.set(`${x} ${y}`, (many.get(`${x} ${y}`) ?? 0) + 1); }
  const flows = [...many].map(([k, n]) => [...k.split(" ").map(Number), n] as [number, number, number]);
  return { files: leaves, parts, flows, rows: rowsOf(parts.length, flows) };
}

/** What a part is called. What is left over has no name of its own, but where it is the biggest part and lies in the main folder it is the project itself, so it takes that name. */
export const titleOf = (plan: Plan, n: number, project: string) => plan.parts[n].name || (plan.parts.every((p) => p.files.length <= plan.parts[n].files.length && p.name !== plan.files[p.files[0]].path) && plan.parts[n].files.filter((i) => !plan.files[i].path.includes("/")).length * 2 > plan.parts[n].files.length ? project.split("/").at(-1)! : null);

/** The names a file defines, so that a question can find it and a model knows what is in it without reading it. */
export const namesIn = (text: string, most = 10) => [...new Set(all(text, /^[ \t]*(?:export\s+)?(?:default\s+)?(?:public\s+|private\s+|protected\s+|static\s+|abstract\s+|final\s+|pub(?:\([^)]*\))?\s+|async\s+)*(?:function\*?|class|def|func|fn|interface|struct|enum|trait|type|const|object|module)\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w+)/gm))].slice(0, most);
