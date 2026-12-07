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

test("Education search index is generated only after protected course HTML is returned", () => {
  const script = fs.readFileSync(path.join(root, "js/education-access.js"), "utf8");
  const page = fs.readFileSync(path.join(root, "education.html"), "utf8");
  const contentMount = script.indexOf("mount.innerHTML = content.html;");
  const indexBuild = script.indexOf("window.setTimeout(buildEducationIndex, 0);", contentMount);
  assert.ok(contentMount >= 0 && indexBuild > contentMount);
  assert.ok(script.indexOf("if (!access.active)") < script.indexOf('fetch(API + "/education/content/"'));
  assert.match(script, /function buildEducationIndex\(\)/);
  assert.match(script, /querySelectorAll\("h2, h3"\)/);
  assert.match(script, /search\.addEventListener\("input"/);
  assert.match(script, /entry\.searchText\.includes\(query\)/);
  assert.match(script, /hm:languagechange/);
  assert.match(script, /window\.setTimeout\(buildEducationIndex, 0\)/);
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
});

test("Education index uses text nodes and keeps course bodies out of public translation files", () => {
  const script = fs.readFileSync(path.join(root, "js/education-access.js"), "utf8");
  const translations = fs.readFileSync(path.join(root, "js/i18n/translations.js"), "utf8");
  assert.match(script, /link\.textContent = labelText/);
  assert.match(script, /link\.href = "#" \+ heading\.id/);
  assert.doesNotMatch(translations, /education\.index\..*?(?:lesson|course body)/i);
});
