const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Public Health & Prevention is the parent of the five core Education areas", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "education.html"), "utf8");
  const translations = fs.readFileSync(path.join(root, "js/i18n/translations.js"), "utf8");
  const start = html.indexOf('<section class="container education-parent">');
  const end = html.indexOf("</section>", start);
  assert.notEqual(start, -1, "Education parent section must exist");
  assert.notEqual(end, -1, "Education parent section must close");
  const section = html.slice(start, end);
  assert.ok(section.includes('data-i18n="education.publicHealth.title"'));
  const keys = [
    "education.foodSafety.title",
    "education.oral.title",
    "education.detox.title",
    "education.fitness.title",
    "education.nutrition.title"
  ];
  for (const key of keys) {
    assert.ok(section.includes('data-i18n="' + key + '"'), key + " must be nested under Public Health & Prevention");
  }
  assert.equal((section.match(/<h3 data-i18n=/g) || []).length, 5, "exactly five core content headings must be nested");
  assert.match(section, /class="education-subject-grid"/);
  for (const key of ["education.publicHealth.title", "education.publicHealth.body", "education.oral.title", "education.oral.body", "education.detox.title", "education.detox.body", "education.foundation.title", "education.foundation.body"]) {
    assert.equal(translations.split(JSON.stringify(key) + ":").length - 1, 3, key + " must be translated into Chinese, Japanese and Korean");
  }
});
