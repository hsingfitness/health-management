const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const pages = [
  "healthy-kids-world.html",
  "healthy-kids-world-store.html",
  "healthy-kids-world-ebooks.html",
  "healthy-kids-world-ebook-food-safety.html",
  "healthy-kids-world-ebook-oral-health.html",
  "healthy-kids-world-ebook-body-systems.html",
  "healthy-kids-world-ebook-fitness.html",
  "healthy-kids-world-ebook-nutrition.html",
  "healthy-kids-world-worksheets.html",
  "healthy-kids-world-teacher-resources.html",
  "healthy-kids-world-parent-guide.html",
  "healthy-kids-world-assessment-pack.html",
  "healthy-kids-world-quiz.html",
  "healthy-kids-world-certificate.html",
  "healthy-kids-world-animation-preview.html",
  "healthy-kids-world-animation-oral-health.html",
  "healthy-kids-world-animation-body-systems.html",
  "healthy-kids-world-animation-fitness.html",
  "healthy-kids-world-animation-nutrition.html",
  "healthy-kids-world-video-food-safety.html",
  "healthy-kids-world-video-oral-health.html",
  "healthy-kids-world-video-body-systems.html",
  "healthy-kids-world-video-fitness.html",
  "healthy-kids-world-video-nutrition.html",
  "healthy-kids-world-captions.html",
  "healthy-kids-world-character-bible.html",
  "healthy-kids-world-audio-production.html",
  "healthy-kids-world-visual-production.html",
  "healthy-kids-world-production-tracker.html",
  "healthy-kids-world-social-launch-kit.html"
];

test("all Healthy Kids World pages keep a consistent accessible document foundation", () => {
  pages.forEach((file) => {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(html, /<!doctype html>/i, file + " must declare an HTML doctype");
    assert.match(html, /<html\b[^>]*\blang=["'][^"']+["']/i, file + " must declare its document language");
    assert.match(html, /<meta\s+name=["']viewport["']/i, file + " must declare a responsive viewport");
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, file + " must have exactly one main heading");
    assert.equal((html.match(/<main\b/gi) || []).length, 1, file + " must have one main landmark");
    assert.match(html, /<a\b[^>]*class=["'][^"']*skip-link[^"']*["'][^>]*href=["']#main-content["']/i, file + " must provide a skip link to main content");
    assert.match(html, /<main\b[^>]*id=["']main-content["']/i, file + " skip link target must exist");
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, file + " must not use inline event handlers");
    const images = [...html.matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);
    images.forEach((image, index) => {
      assert.match(image, /\balt=["'][^"']*["']/i, file + " image " + (index + 1) + " must have an alt attribute");
    });
  });
});
