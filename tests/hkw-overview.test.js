const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const store = fs.readFileSync(path.join(ROOT, "education.html"), "utf8");

test("Healthy Kids World is presented as a focused PDF and video shop", () => {
  assert.match(store, /PDF Products/);
  assert.match(store, /Video Products/);
  assert.match(store, /About Healthy Kids World/);
  assert.match(store, /contact\.html/);
  assert.doesNotMatch(store, /quiz|teacher resources|student progress|completion certificate/i);
});

test("the store includes search and social sharing metadata", () => {
  assert.match(store, /name="description"/);
  assert.match(store, /property="og:title"/);
  assert.match(store, /name="twitter:card"/);
  assert.match(store, /rel="canonical"/);
});
