import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import { POST as take } from "@/app/agent/in/route";
import { POST as dialling } from "@/app/agent/dial/route";
import manifest from "@/app/manifest";
import { after, begin, inOne, LINES, opening, over, reply, TRIES, type Course } from "@/lib/agent/course";
import { answers, callOf, canCall, decent, mobile, rightCode, setup } from "@/lib/agent/phone";
import { toPoints, tooMany } from "@/lib/agent/points";
import { readHeard, readLines, readSame } from "@/lib/agent/read";
import { askLink, canAsk, doneLink, MOST_POINTS, open, phone, type Ask, type Done } from "@/lib/explain/link";
import { LANGUAGE_LIST } from "@/lib/game/languages";
import { LONGEST } from "@/lib/message/text";
import { loadMessages } from "@/lib/messages";
import { VISITOR } from "@/lib/visitor";

const points = ["यह गोली रोज़ सुबह नाश्ते के बाद लीजिए।", "ठीक लगे तब भी गोली बंद मत कीजिए।", "एक महीने बाद फिर दिखाने आइए।"];
const ask = (x: Partial<Ask> = {}): Ask => ({ language: "hi", listener: "patient", from: "डॉ. मीना", back: "919812345678", points, ...x });
const done = (x: Partial<Done> = {}): Done => ({ ...ask(), first: [true, false, false], got: [true, true, false], said: "गोली नाश्ते के बाद", asked: "चाय के साथ?", english: "The tablet after breakfast", ...x });

test("a message for the agent comes out of its link as it went in", () => {
  for (const x of [ask(), ask({ back: null }), ask({ listener: "grandmother", points: points.slice(0, 1) }), ask({ listener: "customer", from: "Ravi" })]) assert.deepEqual(open(`#${askLink(x)}`), { ask: x });
});
test("so does the answer, with what was clear at first and what was clear in the end", () => {
  for (const x of [done(), done({ asked: null, english: null }), done({ first: [false, false, false], got: [true, true, true] })]) assert.deepEqual(open(doneLink(x)), { done: x });
});
test("a link for the agent that was cut off, changed or made up opens nothing", () => {
  const a = askLink(ask()), d = doneLink(done());
  for (const link of [a, d]) for (let n = 1; n < 12; n++) assert.equal(open(link.slice(0, -n)), null);
  for (const bad of [a.replace("patient", "customer"), a.replace("ask.hi", "ask.bn"), a.replace("ask.", "done."), d.replace("done.", "ask."), d.replace(".1.3.", ".1.7."), "ask.hi.patient.AAAA", "ask", "done.hi.patient.1.1."]) assert.equal(open(bad), null, bad);
  assert.equal(open(askLink(ask({ listener: "news" as Ask["listener"] }))), null);
  assert.equal(open(askLink(ask({ points: Array(MOST_POINTS + 1).fill("एक दो") }))), null);
  assert.equal(open(askLink(ask({ from: "" }))), null);
});
test("nobody can put another line, or a number that is none, into a link", () => {
  assert.deepEqual(open(askLink(ask({ from: "Ravi\nBank" }))), { ask: ask({ from: "Ravi Bank" }) });
  assert.equal(canAsk(ask({ back: "javascript:1" })), false);
});
test("a phone number is read the way people write it", () => {
  for (const x of ["98123 45678", "+91 98123-45678", "0 9812345678", "919812345678"]) assert.equal(phone(x), "919812345678", x);
  for (const x of ["", "12345", "abc", "+91 98123"]) assert.equal(phone(x), null, x);
  assert.ok(mobile("919812345678") && !mobile("911123456789") && !mobile("14155550123") && !mobile(null));
});

const heard = (got: number[], asked: string | null = null) => ({ said: "…", got: points.map((_, i) => got.includes(i)), asked });
const run = (...all: ReturnType<typeof heard>[]) => all.reduce(after, begin(points.length));
test("someone who understood everything is not asked again", () => {
  const c = run(heard([0, 1, 2]));
  assert.ok(over(c)); assert.deepEqual(reply(begin(3), c, points).lines, [{ text: LINES.all }]);
});
test("the agent goes over one missing point at a time, and what was clear stays clear", () => {
  const a = run(heard([0])), b = after(a, heard([1])), c = after(b, heard([2]));
  assert.deepEqual([a.at, b.at, c.at], [1, 2, null]); assert.deepEqual(c.first, [true, false, false]); assert.deepEqual(c.got, [true, true, true]);
  assert.deepEqual(reply(begin(3), a, points).lines, [{ text: LINES.part }, { point: points[1] }, { text: LINES.tell }]);
  assert.deepEqual(reply(a, b, points).lines[0], { text: LINES.next });
});
test("it stops after the second time, and says that a person has to help", () => {
  let c: Course = begin(3), turns = 0;
  while (!over(c)) { c = after(c, heard([])); assert.ok(++turns < 20); }
  assert.equal(turns, 1 + points.length * TRIES);
  assert.deepEqual(reply({ ...c, at: 2 }, c, points).lines, [{ text: LINES.rest }]);
  assert.equal(reply(run(heard([])), run(heard([]), heard([])), points).slow, true);
});
test("a question is written down and passed on, never answered", () => {
  const a = run(heard([0], "Can I take it with tea?")), b = after(a, heard([1]));
  assert.deepEqual(reply(begin(3), a, points).lines[0], { text: LINES.question }); assert.equal(b.asked, "Can I take it with tea?");
  assert.ok(!reply(a, b, points).lines.some((l) => "text" in l && l.text === LINES.question));
});
test("the agent says only its own lines and the sentences it was given", () => {
  const own = new Set<string>(Object.values(LINES)), lines = [...opening(points), ...reply(begin(3), run(heard([], "why?")), points).lines];
  for (const l of lines) assert.ok("text" in l ? own.has(l.text) : points.includes(l.point));
});

test("an answer counts only where the judge shows the words for it", () => {
  assert.deepEqual(readHeard("1 | after breakfast | Y\n2 | - | Y\n3 | | N\nQ: -", 3, "after breakfast"), { got: [true, false, false], asked: null });
  assert.equal(readHeard("1 | after breakfast | Y", 3, "x"), null);
  assert.equal(readHeard("1 | a | N\nQ: Can I take it with tea?", 1, "Can I take it with tea?")?.asked, "Can I take it with tea?");
});
test("the check of a translation says yes only to what it found in the message", () => {
  assert.deepEqual(readSame("1 | Your BP is high | Y\n2 | - | Y\n3 | Stop it when you feel well | N", 3), [true, false, false]);
  assert.equal(readSame("1 | Your BP is high | Y", 2), null); // a sentence without a verdict is asked again, never taken as right
  assert.deepEqual(readLines("1 | Take this pill.\n2 | Do not stop.", 2), ["Take this pill.", "Do not stop."]); assert.equal(readLines("1 | Take this pill.\n2 | -", 2), null);
});
test("the longest message still fits into one request to ring someone", () => {
  const long = Array(MOST_POINTS).fill("क".repeat(Math.floor(LONGEST / MOST_POINTS) - 1));
  assert.ok(Buffer.byteLength(JSON.stringify({ code: "x".repeat(100), ask: askLink(ask({ points: long })), number: "+919812345678" })) < 8000);
});
test("two answers do not run into one", () => {
  assert.equal(inOne(["दवा रोज़ खानी है", "क्या चाय के साथ?", "ठीक है।"], "hi"), "दवा रोज़ खानी है। क्या चाय के साथ? ठीक है।"); assert.equal(inOne(["Every day", "In a month."]), "Every day. In a month.");
});
test("a message is cut into single things to understand", () => {
  assert.deepEqual(toPoints("नमस्ते दीदी। यह गोली रोज़ लीजिए। इसे बंद मत कीजिए।"), ["नमस्ते दीदी। यह गोली रोज़ लीजिए।", "इसे बंद मत कीजिए।"]);
  assert.ok(tooMany(Array(MOST_POINTS + 1).fill("x")));
});

const ENV = { SARVAM_CALL_KEY: "k", SARVAM_CALL_AGENT: "org/ws/app/3", SARVAM_CALL_FROM: "conn/+918012345678", CALL_CODE: "a-long-code-1234", SARVAM_API_KEY: "test" }, real = globalThis.fetch, had = { ...process.env };
let sent: { url: string; body: Record<string, any> | null; key: string | null }[] = [], answer: (url: string) => unknown = () => ({});
beforeEach(() => { Object.assign(process.env, ENV); sent = []; globalThis.fetch = (async (url: string, init: RequestInit = {}) => { sent.push({ url: String(url), body: init.body ? JSON.parse(String(init.body)) : null, key: new Headers(init.headers).get("X-API-Key") }); return Response.json(answer(String(url))); }) as typeof fetch; });
afterEach(() => { globalThis.fetch = real; for (const k of Object.keys(ENV)) if (had[k] === undefined) delete process.env[k]; else process.env[k] = had[k]; });
const post = (body: object, result = false) => dialling(new Request(`https://a.test/agent/dial${result ? "?result" : ""}`, { method: "POST", headers: { origin: "https://a.test", host: "a.test", "x-real-ip": "5.5.5.5", cookie: `${VISITOR}=${randomUUID()}`, "content-type": "application/json" }, body: JSON.stringify(body) }));

test("calls are off until everything is set up", async () => {
  assert.ok(canCall());
  for (const k of Object.keys(ENV)) { const v = process.env[k]; delete process.env[k]; assert.equal(canCall(), false, k); process.env[k] = v; }
  assert.equal(setup({ ...ENV, CALL_CODE: "short" }), null); assert.equal(setup({ ...ENV, SARVAM_CALL_AGENT: "org/../app/3" }), null);
});
test("nobody is rung without the code, on a foreign number, or with a message that is not whole", async () => {
  for (const [body, error] of [[{ code: "wrong", ask: askLink(ask()), number: "9812345678" }, "bad_code"], [{ ask: askLink(ask()), number: "9812345678" }, "bad_code"], [{ code: ENV.CALL_CODE, ask: "x", number: "9812345678" }, "bad_request"], [{ code: ENV.CALL_CODE, ask: askLink(ask()), number: "+1 415 555 0123" }, "bad_number"]] as const)
    assert.equal((await (await post(body)).json()).error, error);
  assert.equal(sent.length, 0); assert.ok(rightCode(ENV.CALL_CODE) && !rightCode(undefined));
});
test("nobody is rung early in the morning or at night", () => {
  for (const [utc, ok] of [["2026-12-29T03:29:00Z", false], ["2026-12-29T03:31:00Z", true], ["2026-12-29T14:29:00Z", true], ["2026-12-29T14:31:00Z", false], ["2026-12-29T19:00:00Z", false]] as const) assert.equal(decent(new Date(utc)), ok, utc);
});
test("the first thing said on the phone is the approved text, word for word, in every language", async () => {
  for (const language of LANGUAGE_LIST) {
    const out = await callOf(ask({ language }), "919812345678", setup()!), first = out.app_config.app_overrides.initial_bot_message, messages = await loadMessages(language);
    assert.ok(first.includes(points.join(" ")) && first.includes("डॉ. मीना") && first.endsWith(messages[LINES.ask]!) && !first.includes("{"), language);
    assert.equal(out.user_config.user_phone_number, "+919812345678");
  }
});
const at = "/analytics/v1/org/ws/app";
const went = (attempt: object, messages: object[] = []) => (url: string) => (url.includes("/attempts") ? { items: [{ attempt_id: "other", connectivity_status: "connected" }, attempt] } : { messages });
test("the result of a call is not there at once, and nobody may have answered", async () => {
  const body = { code: ENV.CALL_CODE, ask: askLink(ask()), id: "a1" };
  answer = () => ({ items: [] }); assert.deepEqual(await (await post(body, true)).json(), { state: "waiting" });
  answer = went({ attempt_id: "a1", interaction_id: null, connectivity_status: "no_answer", end_datetime: null }); assert.deepEqual(await (await post(body, true)).json(), { state: "missed" });
  answer = went({ attempt_id: "a1", interaction_id: "i1", connectivity_status: "connected", end_datetime: null }); assert.deepEqual(await (await post(body, true)).json(), { state: "waiting" });
  assert.ok(sent.every((s) => s.url.startsWith(`https://apps.sarvam.ai/api${at}/attempts?`) && s.key === "k"));
});
test("what they said first is kept apart from what they said after more explaining", () => {
  const say = (role: "assistant" | "user", content: string) => ({ role, content });
  assert.deepEqual(answers([say("assistant", "A"), say("user", "one"), say("user", "two"), say("assistant", "B"), say("user", "three")]), { first: "one two", all: "one two three" });
  assert.deepEqual(answers([say("assistant", "A")]), { first: "", all: "" });
});

test("a message shared from another app goes on after the #, where no server sees it", async () => {
  const form = new FormData(); form.set("text", "Take this tablet every day."); form.set("title", "Take this"); form.set("url", "");
  const res = await take(new Request("https://a.test/agent/in", { method: "POST", body: form }));
  assert.equal(res.status, 303); assert.equal(res.headers.get("location"), `/agent#say=${encodeURIComponent("Take this tablet every day.")}`);
  assert.equal((await take(new Request("https://a.test/agent/in", { method: "POST", body: "nothing" }))).headers.get("location"), "/agent");
  assert.equal(manifest().share_target?.action, "/agent/in");
});
