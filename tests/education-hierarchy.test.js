const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Education course bodies are no longer published in static GitHub Pages files", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "education.html"), "utf8");
  const backend = fs.readFileSync(path.join(root, "backend/app/routers/education.py"), "utf8");
  const translations = fs.readFileSync(path.join(root, "js/i18n/translations.js"), "utf8");
  assert.match(html, /data-education-slug="education"/);
  assert.match(html, /education-access\.js/);
  assert.doesNotMatch(html, /education-parent|education-subject-grid|Learn to control food-safety risks/);
  assert.match(backend, /membership_is_active/);
  assert.match(backend, /private\.education_content/);
  assert.match(backend, /@router\.get\("\/content\/\{slug\}"\)/);
  for (const key of ["education.publicHealth.body", "education.foodSafety.body", "education.oral.body", "education.detox.body", "education.nutrition.body"]) {
    assert.doesNotMatch(translations, new RegExp(key.replaceAll(".", "\\.")));
  }
});


test("Healthy Kids World e-books provide optional accessible browser read-aloud controls", () => {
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
