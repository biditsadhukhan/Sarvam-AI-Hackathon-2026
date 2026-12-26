import assert from "node:assert/strict";
import { test } from "node:test";
import { LANGUAGE_LIST, LANGUAGES } from "@/lib/game/languages";
import { at, explain, facts, line, LINES, said } from "@/lib/health/lines";
import { clean, read, saidAll, TIMES, type Medicine } from "@/lib/health/plan";

const rx = (how_often: string, more: object = {}) => read({ name: "Tab. Test 5 mg", how_often, ...more })!;

test("the usual shorthand becomes times of the day", () => {
  for (const [often, doses] of [["1-0-1", [1, 0, 0, 1]], ["1 - 1 - 1", [1, 1, 0, 1]], ["1-1-1-1", [1, 1, 1, 1]], ["½-0-1", [.5, 0, 0, 1]], ["1/2-0-1/2", [.5, 0, 0, .5]], ["1 1/2-0-0", [1.5, 0, 0, 0]], ["0-0-1", [0, 0, 0, 1]], ["X-X-1", [0, 0, 0, 1]], ["1+0+1", [1, 0, 0, 1]],
    ["BD", [1, 0, 0, 1]], ["b.i.d", [1, 0, 0, 1]], ["TDS", [1, 1, 0, 1]], ["t.i.d.", [1, 1, 0, 1]], ["QID", [1, 1, 1, 1]], ["HS", [0, 0, 0, 1]], ["at bedtime", [0, 0, 0, 1]], ["every morning", [1, 0, 0, 0]], ["twice a day", [1, 0, 0, 1]]] as const)
    assert.deepEqual(rx(often).doses, doses, often);
});
test("what the paper leaves open is pointed out", () => {
  assert.deepEqual([rx("OD").doses, rx("OD").look.includes("when")], [[1, 0, 0, 0], true]);
  for (const s of ["", "as told", "Q6H"]) assert.ok(rx(s).look.includes("when") && !rx(s).doses.some(Boolean), s);
  assert.deepEqual(rx("1-0-1").look, []);
  assert.ok(rx("BD").look.includes("amount") && !rx("BD", { amount: "1 tab" }).look.includes("amount"));
  assert.ok(rx("1-0-1", { duration: "till review" }).look.includes("days"));
  assert.ok(rx("1-0-1", { food: "with milk" }).look.includes("food"));
  assert.ok(read({ name: "Telma", how_often: "1-0-0" }, false)!.look.includes("name"));
});
test("a medicine that is not for every day is never read out as daily", () => {
  for (const s of ["once a week", "1-0-0 weekly", "OD alternate days", "EOD", "3 times a week", "1 tab every Monday", "stat", "every other day", "once weekly"]) {
    const m = rx(s);
    assert.ok(m.how === "other" && !m.doses.some(Boolean) && m.look.includes("when"), s);
  }
  assert.equal(rx("1-0-0", { duration: "once a week for 4 weeks" }).how, "other");
  for (const s of ["SOS", "BD PRN", "1-0-1 if needed"]) assert.equal(rx(s).how, "needed", s);
});
test("amounts, food and days", () => {
  const syrup = read({ name: "Syp. Cough", how_often: "TDS", amount: "5 ml", food: "PC", duration: "x 5 days" })!;
  assert.deepEqual([syrup.unit, syrup.doses, syrup.food, syrup.days, syrup.look], ["ml", [5, 5, 0, 5], "after", 5, []]);
  assert.deepEqual(read({ name: "Syrup X", how_often: "1-0-1", amount: "2.5 ml" })!.doses, [2.5, 0, 0, 2.5]);
  assert.ok(read({ name: "Syrup X", how_often: "1-0-1" })!.look.includes("amount"));
  assert.deepEqual(rx("BD", { amount: "500 mg" }).doses, [1, 0, 0, 1]); // a strength is not 500 tablets
  for (const [s, n] of [["5 days", 5], ["14d", 14], ["2 weeks", 14], ["1 month", 30], ["5/7", 5], ["2/52", 14], ["1/12", 30]] as const) assert.equal(rx("1-0-1", { duration: s }).days, n, s);
  assert.equal(rx("1-0-1", { food: "before food" }).food, "before");
  assert.equal(read({ name: null }), null);
});
test("only a medicine that makes sense reaches the voice", () => {
  const ok: Medicine = { name: "Dolo 650", unit: "tablet", how: "daily", doses: [1, 0, 0, 1], food: "after", days: 5 };
  assert.deepEqual(clean({ ...ok, extra: 1 }), ok);
  for (const bad of [null, { ...ok, name: "" }, { ...ok, name: "x".repeat(61) }, { ...ok, doses: [0, 0, 0, 0] }, { ...ok, doses: [1] }, { ...ok, doses: [99, 0, 0, 0] }, { ...ok, unit: "kg" }, { ...ok, days: 1.5 }, { ...ok, food: "x" }]) assert.equal(clean(bad), null);
});
for (const l of LANGUAGE_LIST) test(`${l}: the voice helper has every line, in its own letters`, () => {
  const own = new RegExp(`^[${LANGUAGES[l].letters}\\s\\d.,।?!\\u200c\\u200d]+$`), m: Medicine = { name: "Dolo", unit: "tablet", how: "daily", doses: [1, .5, 1.5, 2], food: "after", days: 5 };
  for (const x of LINES) assert.match(line(x, l), own);
  for (const unit of ["tablet", "capsule", "ml", "drops", "use"] as const) for (const how of ["daily", "needed", "other"] as const) for (const f of facts({ ...m, unit, how }, l)) assert.match(f, own);
  assert.equal(facts(m, l).length, 6);
  assert.ok(explain(m, l).startsWith("Dolo"));
  TIMES.forEach((time, i) => assert.deepEqual(said(at(time, l), l), TIMES.map((_, j) => i === j), time));
  assert.equal(new Set(facts({ ...m, doses: [1, 1, 1, 1] }, l)).size, 6);
});

test("a talk that ended early does not count as every medicine said back", () => {
  const daily: Medicine = { name: "Dolo", unit: "tablet", how: "daily", doses: [1, 0, 0, 0], food: null, days: null }, needed: Medicine = { ...daily, how: "needed", doses: [0, 0, 0, 0] };
  assert.equal(saidAll([daily, daily, needed], [true, true, null]), true);
  assert.equal(saidAll([daily, daily], [true, null]), false);
  assert.equal(saidAll([daily, daily], [true, false]), false);
  assert.equal(saidAll([needed], [null]), false);
});
