const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

test("main site navigation points to one simple Digital Store", () => {
  for (const file of ["index.html", "marketplace.html"]) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(html, /href="education\.html">Digital Store<\/a>/, file);
    assert.doesNotMatch(html, /education-mega-menu|nav\.education/);
  }
});

test("the Education route contains only PDF, video and basic About sections", () => {
  const html = fs.readFileSync(path.join(root, "education.html"), "utf8");
  assert.match(html, /PDF Books &amp; Learning Resources/);
  assert.match(html, /Educational Videos/);
  assert.match(html, /About the Education Hub/);
  assert.match(html, /id="healthy-kids-world"/);
  assert.match(html, /js\/healthy-kids-store\.js/);
  assert.doesNotMatch(html, /quiz|learning progress|teacher lesson|membership|student account/i);
});

test("legacy education portals redirect to the digital store", () => {
  for (const file of ["healthy-kids-world.html", "healthy-kids-world-store.html", "education-membership.html"]) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(html, /url=education\.html/);
    assert.match(html, /location\.replace\("education\.html"\)/);
  }
});

test("digital store loads only approved digital PDF and video products and uses secure checkout", () => {
  const script = fs.readFileSync(path.join(root, "js/healthy-kids-store.js"), "utf8");
  assert.match(script, /\/products\?lang=en/);
  assert.match(script, /digital_video/);
  assert.match(script, /digital_pdf/);
  assert.match(script, /create-checkout-session/);
  assert.match(script, /my-learning\.html\?checkout=success/);
  assert.match(script, /isLoggedIn\(\)/);
});

test("empty catalogue shows clearly labelled, non-purchasable PDF and video demo cards", () => {
  const script = fs.readFileSync(path.join(root, "js/healthy-kids-store.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "education.html"), "utf8");
  assert.match(script, /createDemoCard\("pdf"\)/);
  assert.match(script, /createDemoCard\("video"\)/);
  assert.match(script, /Preview only · Not for sale/);
  assert.match(script, /button\.disabled\s*=\s*true/);
  assert.match(script, /no file is attached and no payment can be made/i);
  assert.match(html, /digital-card--demo/);
});

test("language switcher keeps its accessible disclosure and keyboard behaviour", () => {
  const script = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "assets/css/style.css"), "utf8");
  assert.match(script, /id="lang-toggle" aria-controls="lang-menu" aria-expanded="false"/);
  assert.doesNotMatch(script, /role="menu"|setAttribute\("role", "menuitem"\)/);
  assert.match(script, /e\.key === "Escape" && menuEl && menuEl\.classList\.contains\("is-open"\)[\s\S]*?closeMenu\(\);\s*toggleBtn\.focus\(\);/);
  assert.match(css, /\.language-menu\s*\{[\s\S]*?visibility:\s*hidden;/);
  assert.match(css, /\.language-menu\.is-open\s*\{[\s\S]*?visibility:\s*visible;/);
});

test("language options are action buttons and return focus to the disclosure toggle", () => {
  const script = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "assets/css/style.css"), "utf8");
  assert.match(script, /document\.createElement\("button"\)[\s\S]*?item\.type = "button"/);
  assert.match(script, /querySelectorAll\("button\[data-lang\]"\)/);
  assert.match(script, /setAttribute\("aria-pressed", active \? "true" : "false"\)/);
  assert.match(script, /setLanguage\(lang\.code\);\s*closeMenu\(\);\s*toggleBtn\.focus\(\);/);
  assert.match(css, /\.language-menu button\s*\{[\s\S]*?width:\s*100%;[\s\S]*?cursor:\s*pointer;/);
});

test("language toggle accessible name is translated in all supported languages", () => {
  const script = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");
  const dictionaries = fs.readFileSync(path.join(root, "js/i18n/translations.js"), "utf8");
  assert.doesNotMatch(script, /data-i18n-aria-label="a11y\.changeLanguage"/);
  assert.match(script, /aria-label="EN, Change language"/);
  assert.match(script, /toggleBtn\.setAttribute\("aria-label", lang\.short \+ ", " \+ changeLanguageLabel\)/);
  for (const phrase of ["切换语言", "言語を変更", "언어 변경"]) {
    assert.ok(dictionaries.includes(phrase), "missing translated language-toggle label: " + phrase);
  }
});
