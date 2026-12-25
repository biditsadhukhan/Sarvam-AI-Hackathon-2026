import assert from "node:assert/strict";
import test from "node:test";
import { english, fit, page, sentences } from "@/lib/message/text";

test("a page is read in order, tables line by line, without what Document AI says about pictures", () => {
  const blocks = [
    { reading_order: 3, layout_tag: "table", text: "<table><thead><tr><th>टीका</th><th>समय</th></tr></thead><tbody><tr><td>टिटनेस</td><td>16 सप्ताह</td></tr></tbody></table>" },
    { reading_order: 1, layout_tag: "section-title", text: "सूचना" },
    { reading_order: 2, layout_tag: "paragraph", text: "• दस्त होने पर ORS दें ।\n\nरोज़ 1 गोली &amp; पानी" },
    { reading_order: 4, layout_tag: "image", text: "एक महिला की तस्वीर" },
    { reading_order: 5, layout_tag: "page-number", text: "12" },
  ];
  assert.equal(page(blocks, "hi"), "सूचना।\nदस्त होने पर ORS दें।\nरोज़ 1 गोली & पानी।\nटीका: समय।\nटिटनेस: 16 सप्ताह।".normalize("NFC"));
  assert.equal(page([{ text: "Take one tablet" }], "hi"), "Take one tablet.");
  assert.equal(page([], "hi"), "");
  const wrapped = (text: string) => page([{ text, layout_tag: "paragraph" }], "hi");
  assert.equal(wrapped("रक्त दिखने पर तत्काल स्वास्थ्य\nकेंद्र जाएँ।"), "रक्त दिखने पर तत्काल स्वास्थ्य केंद्र जाएँ।".normalize("NFC")); // one sentence on two lines
  assert.equal(wrapped("ORS दें\n- खाना दें\n2. पानी दें"), "ORS दें।\nखाना दें।\n2. पानी दें।".normalize("NFC"));
});
test("only a text wholly in Latin letters is offered to be put in the language", () => {
  assert.ok(english("roz 1 goli, BP"));
  for (const s of ["रोज़ BP नापें", "", "12.5"]) assert.ok(!english(s));
});
test("sentences end at a danda, a stop or a new line, but not inside a number", () => {
  assert.deepEqual(sentences("रोज़ 2.5 ml दें। फिर आएँ\nTake it. Then rest."), ["रोज़ 2.5 ml दें।", "फिर आएँ", "Take it.", "Then rest."]);
  assert.deepEqual(sentences("ओ.आर.एस. का घोल दें। Give O.R.S. now. Rest."), ["ओ.आर.एस. का घोल दें।", "Give O.R.S. now.", "Rest."]);
});
test("a long message is cut after a whole sentence, and says so", () => {
  assert.deepEqual(fit("एक। दो।", 20), { text: "एक। दो।", cut: false });
  assert.deepEqual(fit("एक। दो। तीन चार", 9), { text: "एक। दो।", cut: true });
  assert.equal(fit("x".repeat(30), 9).text.length, 9);
});
