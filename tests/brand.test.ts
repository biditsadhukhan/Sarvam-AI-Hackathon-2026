import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { MAKERS } from "@/lib/brand";

test("a link of a maker is empty or a full https address of the right place", () => {
  for (const m of MAKERS) {
    for (const link of [m.github, m.linkedin, m.site]) assert.ok(link === "" || (link.startsWith("https://") && URL.canParse(link)), `${m.name}: ${link}`);
    assert.ok(m.github === "" || new URL(m.github).host === "github.com", m.github);
    assert.ok(m.linkedin === "" || /(^|\.)linkedin\.com$/.test(new URL(m.linkedin).host), m.linkedin);
    assert.ok(!m.photo || existsSync(`public${m.photo}`), m.photo);
  }
});
