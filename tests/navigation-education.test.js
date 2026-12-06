const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pages = [
  "index.html",
  "education.html",
  "marketplace.html",
  "contact.html",
  "login.html",
  "signup.html",
  "admin.html",
  "assessment.html",
  "assessment_member.html",
  "assessment_vip.html",
  "fitness/index.html",
  "fitness/strength.html",
  "fitness/control.html",
  "fitness/power.html"
];

test("all site navigation uses one Education dropdown instead of a separate Fitness button", () => {
  const root = path.join(__dirname, "..");
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.equal((html.match(/data-i18n="nav.education"/g) || []).length, 1, page + " should have one Education navigation item");
    assert.equal((html.match(/data-i18n="nav.fitness"/g) || []).length, 0, page + " should not have a separate Fitness navigation item");
    const dropdown = html.match(/<li class="dropdown">[\\s\\S]*?data-i18n="nav.education"[\\s\\S]*?<\\/li>/);
    assert.ok(dropdown, page + " should have an Education dropdown");
    for (const key of ["education.foodSafety.title", "education.oral.title", "education.detox.title", "education.fitness.title", "education.nutrition.title"]) {
      assert.ok(dropdown[0].includes('data-i18n="' + key + '"'), page + " dropdown missing " + key);
    }
  }
});

test("Education dropdown section links have matching anchor targets", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "education.html"), "utf8");
  for (const id of ["food-preservation", "oral-healthcare", "internal-detoxification", "fitness", "nutrition"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing Education section anchor: " + id);
  }
});
