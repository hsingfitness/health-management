const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("Education and Fitness pages contain only access shells, not course bodies", () => {
  const pages = [
    ["education.html", "education"],
    ["fitness/index.html", "fitness-index"],
    ["fitness/strength.html", "fitness-strength"],
    ["fitness/control.html", "fitness-control"],
    ["fitness/power.html", "fitness-power"]
  ];
  for (const [file, slug] of pages) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(html, new RegExp('data-education-slug="' + slug + '"'));
    assert.match(html, /js\/(?:\.\.\/)?education-access\.js/);
    assert.doesNotMatch(html, /Build Muscle|What Is Power\?|Why Build Muscle\?|Benefits of Power Training/);
  }
});

test("Public translation files do not contain the protected Fitness course copy", () => {
  const translations = fs.readFileSync(path.join(root, "js/i18n/translations.js"), "utf8");
  assert.doesNotMatch(translations, /fitness\.strength\.whyBody/);
  assert.doesNotMatch(translations, /fitness\.control\.whyBody/);
  assert.doesNotMatch(translations, /fitness\.power\.whatBody1/);
});

test("Education membership is a separate, non-indexed subscription page", () => {
  const html = fs.readFileSync(path.join(root, "education-membership.html"), "utf8");
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /education-checkout/);
  assert.match(html, /education-portal/);
  assert.match(html, /education-membership\.js/);
  assert.match(html, /Marketplace purchases and one-off assessment plans/);
});

test("Education access client sends the bearer token before requesting protected content", () => {
  const script = fs.readFileSync(path.join(root, "js/education-access.js"), "utf8");
  assert.match(script, /\/education\/access/);
  assert.match(script, /\/education\/content\//);
  assert.match(script, /Authorization: "Bearer " \+ token/);
  assert.match(script, /education-membership\.html/);
});
