const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const store = fs.readFileSync(path.join(ROOT, "education.html"), "utf8");

test("Healthy Kids World is one learning collection inside the wider Education Hub", () => {
  assert.match(store, /id="healthy-kids-world"/);
  assert.match(store, /Five practical learning areas/);
  assert.match(store, /PDF Books &amp; Learning Resources/);
  assert.match(store, /Educational Videos/);
  assert.match(store, /About the Education Hub/);
  assert.match(store, /js\/healthy-kids-store\.js/);
  assert.doesNotMatch(store, /quiz|teacher resources|student progress|completion certificate/i);
});

test("the store includes search and social sharing metadata", () => {
  assert.match(store, /name="description"/);
  assert.match(store, /property="og:title"/);
  assert.match(store, /name="twitter:card"/);
  assert.match(store, /rel="canonical"/);
});
