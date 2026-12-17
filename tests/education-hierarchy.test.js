const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Education route is a simple public digital product store", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "education.html"), "utf8");
  assert.match(html, /PDF Books &amp; Learning Resources/);
  assert.match(html, /Educational Videos/);
  assert.match(html, /About the Education Hub/);
  assert.match(html, /id="healthy-kids-world"/);
  assert.match(html, /id="hkw-food-preservation"/);
  assert.match(html, /healthy-kids-store\.js/);
  assert.doesNotMatch(html, /education-access\.js|membership|quiz|learning progress|teacher lesson/i);
});



test.skip("Legacy e-book read-aloud pages were retired when the site became a digital store", () => {
  const root = path.join(__dirname, "..");
  const pages = [
    "healthy-kids-world-ebook-food-safety.html",
    "healthy-kids-world-ebook-oral-health.html",
    "healthy-kids-world-ebook-body-systems.html",
    "healthy-kids-world-ebook-fitness.html",
    "healthy-kids-world-ebook-nutrition.html"
  ];
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.match(html, /healthy-kids-world-read-aloud\.js/);
  }
  const reader = fs.readFileSync(path.join(root, "js/healthy-kids-world-read-aloud.js"), "utf8");
  assert.match(reader, /SpeechSynthesisUtterance/);
  assert.match(reader, /data-action="play"/);
  assert.match(reader, /data-action="pause"/);
  assert.match(reader, /data-action="resume"/);
  assert.match(reader, /data-action="stop"/);
  assert.match(reader, /role="status"/);
  assert.match(reader, /Playback starts only when you press Play/);
  assert.doesNotMatch(reader, /localStorage|sessionStorage|fetch\s*\(|XMLHttpRequest|sendBeacon/);
});
