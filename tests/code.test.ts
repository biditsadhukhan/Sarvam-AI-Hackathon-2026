import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, tellFile, walk } from "@/lib/code/ask";
import { links, planOf, titleOf, type File } from "@/lib/code/graph";
import { linkOf, pageOf, readLink } from "@/lib/code/link";

const file = (path: string, text = "x = 1\n"): File => ({ path, text });
const uses = (files: File[]) => links(files).map(([a, b]) => `${files[a].path} > ${files[b].path}`).sort();
/** Stands in for the model: each call gets the next answer, and what was asked is kept. */
async function says<T>(answers: string[], run: () => Promise<T>) {
  const was = globalThis.fetch, key = process.env.SARVAM_API_KEY, asked: string[] = [];
  process.env.SARVAM_API_KEY = "test";
  globalThis.fetch = (async (_: unknown, init: RequestInit) => { asked.push(String(init.body)); return Response.json({ choices: [{ message: { content: answers[Math.min(asked.length, answers.length) - 1] } }] }); }) as typeof fetch;
  try { return { out: await run(), asked }; } finally { globalThis.fetch = was; if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key; }
}

test("a link is read however it was copied", () => {
  for (const x of ["https://github.com/karpathy/micrograd", "github.com/karpathy/micrograd/", "http://www.github.com/karpathy/micrograd.git", "git@github.com:karpathy/micrograd.git", " https://github.com/karpathy/micrograd/blob/master/micrograd/engine.py#L3 ", "https://github.com/karpathy/micrograd?tab=readme"])
    assert.deepEqual(readLink(x), { host: "github", name: "karpathy/micrograd" }, x);
  assert.deepEqual(readLink("https://gitlab.com/gitlab-org/api/client-go/-/tree/main"), { host: "gitlab", name: "gitlab-org/api/client-go" });
});
test("nothing but a repository on the two hosts is ever opened", () => {
  for (const x of ["", "micrograd", "https://github.com/karpathy", "https://example.com/a/b", "https://github.com.evil.com/a/b", "https://evil.com/github.com/a/b", "https://github.com/../b", "https://github.com/a/..", "https://github.com/a b/c", "file:///etc/passwd", "https://github.com@evil.com/a/b", "https://gitlab.com/a"])
    assert.equal(readLink(x), null, x);
});
test("the way back to the site leads to the line", () => {
  const hub = readLink("github.com/a/b")!, lab = readLink("gitlab.com/a/b")!;
  assert.equal(linkOf(hub), "https://github.com/a/b");
  assert.equal(pageOf(hub, "src/a b.ts", 7), "https://github.com/a/b/blob/HEAD/src/a%20b.ts#L7");
  assert.equal(pageOf(lab, "x.go"), "https://gitlab.com/a/b/-/blob/HEAD/x.go");
});
test("arrows come from the import lines", () => {
  assert.deepEqual(uses([file("pkg/engine.py"), file("pkg/nn.py", "import random\nfrom pkg.engine import Value\n"), file("test/test_nn.py", "from pkg import nn\n")]), ["pkg/nn.py > pkg/engine.py", "test/test_nn.py > pkg/nn.py"]);
  assert.deepEqual(uses([file("src/index.ts", 'import { a } from "./lib/a";\nimport x from "react";\nexport * from "./b";'), file("src/lib/a.ts"), file("src/b/index.tsx")]), ["src/index.ts > src/b/index.tsx", "src/index.ts > src/lib/a.ts"]);
  assert.deepEqual(uses([file("index.js", "module.exports = require('./lib/express');"), file("lib/express.js", "// require('./nothing')\nvar b = require('body-parser');")]), ["index.js > lib/express.js"]);
  assert.deepEqual(uses([file("go.mod", "module x.org/a/v3\n"), file("a.go", 'import "x.org/a/v3/net"'), file("net/net.go"), file("other/net/n.go"), file("config/go.mod", "module x.org/a/v3/config\n"), file("config/c.go", 'import (\n\t"fmt"\n\tgit "x.org/a/v3"\n)'), file("config/use/u.go", 'import "x.org/a/v3/config"')]), ["a.go > net/net.go", "config/c.go > a.go", "config/use/u.go > config/c.go"], "several Go modules in one repository");
  assert.deepEqual(uses([file("a.go", "package a\ntype Command struct {\n\tName string\n}\nfunc (c *Command) Run() { check(c) }"), file("args.go", "package a\nfunc check(c *Command) {}\n// Printer is in b.go"), file("b.go", "package a\ntype Printer struct{}\nfunc run() { fmt.check(1) }"), file("sub/c.go", "package sub\nfunc x() { check(1) }")]), ["a.go > args.go", "args.go > a.go"], "Go files of one folder");
});
test("the map holds every code file once, tests aside, and a small project file by file", () => {
  const small = planOf([file("m/engine.py"), file("m/nn.py", "from m.engine import Value\n"), file("setup.py"), file("README.md", "# hello\n")]);
  assert.deepEqual(small.parts.map((p) => p.name).sort(), ["m/engine.py", "m/nn.py", "setup.py"]);
  assert.equal(small.flows.length, 1);
  const row = (name: string) => small.rows.findIndex((r) => r.some((n) => small.parts[n].name === name));
  assert.ok(row("m/nn.py") < row("m/engine.py"), "what starts things stands above what it uses");
  const many = planOf([...["api", "ui", "db"].flatMap((d) => Array.from({ length: 12 }, (_, i) => file(`src/${d}/f${i}.ts`, d === "db" ? "" : 'import "../db/f0";'))), ...Array.from({ length: 5 }, (_, i) => file(`tests/t${i}.test.ts`, 'import "../src/api/f0";'))]);
  const held = many.parts.flatMap((p) => p.files);
  assert.equal(new Set(held).size, held.length);
  assert.equal(held.length, 36);
  assert.ok(many.parts.length <= 10);
  assert.ok(many.parts.some((p) => p.name === "src/db"));
  const flat = planOf([file("go.mod", "module x.org/a\n"), ...Array.from({ length: 20 }, (_, i) => file(`f${i}.go`)), ...Array.from({ length: 5 }, (_, i) => file(`in/g${i}.go`))]);
  assert.deepEqual(flat.parts.map((_, n) => titleOf(flat, n, "x/a")).sort(), ["a", "in"], "what is most of the project has its name");
});
test("a walk names the parts it was given, and nothing else", async () => {
  const files = [file("m/engine.py"), file("m/nn.py", "from m.engine import Value\n"), file("setup.py")], plan = planOf(files);
  const { out, asked } = await says(["A: यह हिसाब सिखाता है।\nP1: यह हिसाब रखता है।\nP2: यह नेटवर्क बनाता है।\nP3: यह इंस्टॉल करता है।\nS1: पहले हिसाब होता है।\nS2: फिर नेटवर्क बनता है।\nS9: यह हिस्सा है ही नहीं।"], () => walk("a/m", files, plan, "hi"));
  assert.equal(asked.length, 1);
  assert.equal(out.parts.length, 3);
  assert.ok(out.steps.length >= 2 && out.steps.every((s) => plan.parts[s.part]));
});
test("a file is explained in order, within its own lines, and asked again when nothing usable came", async () => {
  const files = [file("a.py", Array.from({ length: 20 }, (_, i) => `x${i} = ${i}`).join("\n"))], good = "A: এটা সংখ্যা রাখে।\nL11-900: শেষ অংশ।\nL1-10: প্রথম অংশ।\nL12: only English\nK1: এক।\nK2: দুই।\nK3: তিন।";
  const { out, asked } = await says(["Sorry, no.", good], () => tellFile("a/b", files, planOf(files), 0, 1, "bn"));
  assert.equal(asked.length, 2);
  assert.deepEqual(out.blocks, [{ from: 1, to: 10, say: "প্রথম অংশ।" }, { from: 11, to: 20, say: "শেষ অংশ।" }]);
  assert.equal(out.points.length, 3);
});
test("an answer points only at lines that exist", async () => {
  const files = [file("a.py", "one = 1\ntwo = 2"), file("b.py", "import a\n")];
  const { out } = await says(["1, 2, 77", "यह दो जगह है।\nR: 1:2, 1:99, 5:1"], () => answer("a/b", files, planOf(files), "कहाँ है?", null, "hi"));
  assert.equal(out.say, "यह दो जगह है।");
  assert.equal(out.at.length, 1);
  assert.equal(out.at[0].line, 2);
  const { out: none } = await says(["1", "यह यहाँ नहीं है।\nR: -"], () => answer("a/b", files, planOf(files), "कहाँ है?", null, "hi"));
  assert.deepEqual(none, { say: "यह यहाँ नहीं है।", at: [] });
});
