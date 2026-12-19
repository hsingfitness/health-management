const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("About page translations belong to each supported language dictionary", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "..", "js", "i18n", "translations.js"),
    "utf8"
  );
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: "translations.js" });

  const expected = {
    zh: "关于 Health Management",
    ja: "Health Managementについて",
    ko: "Health Management 소개"
  };

  for (const [language, eyebrow] of Object.entries(expected)) {
    const dictionary = context.window.I18N[language];
    assert.ok(dictionary, "missing language dictionary: " + language);
    assert.equal(dictionary["about.eyebrow"], eyebrow);
    assert.ok(dictionary["about.heroTitle"], language + " About title is missing");
    assert.ok(dictionary["about.boundariesBody"], language + " About service boundary is missing");
  }
});
