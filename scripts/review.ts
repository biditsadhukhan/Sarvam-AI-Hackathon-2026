import { readFileSync, writeFileSync } from "node:fs";
import { apply, print, readReview } from "@/lib/review";

/** Puts a reviewer's file from /review into data/. Usage: npm run review -- akshara-review-hi.json */
const file = process.argv[2];
if (!file) throw new Error("Which file? npm run review -- akshara-review-hi.json");
const review = readReview(readFileSync(file, "utf8"));
for (const list of ["health", "insurance"] as const) {
  const path = `data/${list}-words.json`, old = readFileSync(path, "utf8"), { words, done, left } = apply(JSON.parse(old), list, review);
  if (done.length) writeFileSync(path, old.includes("\r\n") ? print(words).replace(/\n/g, "\r\n") : print(words));
  console.log(`${path}: ${done.length} checked by ${review.reviewer}`);
  for (const l of left) console.log(`  still open  ${l}`);
}
console.log("Now run npm test, and read the change with git diff.");
