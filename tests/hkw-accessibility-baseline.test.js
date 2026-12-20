const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");

test("legacy Healthy Kids World URLs redirect to the simplified digital store", () => {
  const pages = [
    "healthy-kids-world.html",
    "healthy-kids-world-store.html",
    "healthy-kids-world-ebooks.html",
    "healthy-kids-world-worksheets.html",
    "healthy-kids-world-quiz.html",
    "healthy-kids-world-teacher-resources.html",
    "healthy-kids-world-parent-guide.html",
    "healthy-kids-world-assessment-pack.html",
    "healthy-kids-world-certificate.html",
    "healthy-kids-world-videos.html"
  ];
  pages.forEach((file) => {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(html, /<meta name="robots" content="noindex,follow">/i, file + " should not be indexed as a separate product page");
    assert.match(html, /url=education\.html/i, file + " should redirect to the digital store");
    assert.match(html, /href="education\.html(?:#[^"]*)?"/i, file + " should provide a fallback store link");
  });
});
