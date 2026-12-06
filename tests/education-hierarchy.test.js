const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Public Health & Prevention is the parent of the five core Education areas", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "education.html"), "utf8");
  const parent = html.match(/<article class="learning-card education-parent-card">([\\s\\S]*?)<\\/article>/);
  assert.ok(parent, "Public Health & Prevention parent card must exist");
  assert.match(parent[1], /data-i18n="education\.publicHealth\.title"/);
  const children = [...parent[1].matchAll(/<h3 data-i18n="(education\\.(?:foodSafety|oral|detox|fitness|nutrition)\\.title)"/g)].map(match => match[1]);
  assert.deepEqual(children.sort(), [
    "education.detox.title",
    "education.fitness.title",
    "education.foodSafety.title",
    "education.nutrition.title",
    "education.oral.title"
  ]);
  assert.doesNotMatch(html, /<article class="learning-card">[\\s\\S]*?data-i18n="education\.(?:foodSafety|oral|detox|fitness|nutrition)\.title"/);
  assert.match(html, /education-subject-grid/);
});
