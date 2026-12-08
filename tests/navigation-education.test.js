const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pages = [
  "index.html", "education.html", "marketplace.html", "contact.html",
  "login.html", "signup.html", "admin.html", "assessment.html",
  "assessment_member.html", "assessment_vip.html", "fitness/index.html",
  "fitness/strength.html", "fitness/control.html", "fitness/power.html", "education-membership.html"
];

test("all site navigation uses one Education dropdown instead of a separate Fitness button", () => {
  const root = path.join(__dirname, "..");
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), "utf8");
    assert.equal(html.split('data-i18n="nav.education"').length - 1, 1, page + " should have one Education navigation item");
    assert.equal(html.split('data-i18n="nav.fitness"').length - 1, 0, page + " should not have a separate Fitness navigation item");
    const start = html.indexOf('<li class="dropdown');
    const end = html.indexOf("</li>", start);
    assert.notEqual(start, -1, page + " should have a dropdown");
    const dropdown = html.slice(start, end);
    assert.ok(dropdown.includes('data-i18n="nav.education"'), page + " dropdown should be Education");
    for (const key of ["education.foodSafety.title", "education.oral.title", "education.detox.title", "education.fitness.title", "education.nutrition.title"]) {
      assert.ok(dropdown.includes('data-i18n="' + key + '"'), page + " dropdown missing " + key);
    }
  }
});

test("Healthy Kids World exposes five dedicated topic learning pages", () => {
  const root = path.join(__dirname, "..");
  const script = fs.readFileSync(path.join(root, "js/main.js"), "utf8");
  const pages = [
    "healthy-kids-world-food-safety.html",
    "healthy-kids-world-oral-healthcare.html",
    "healthy-kids-world-internal-detoxification.html",
    "healthy-kids-world-fitness.html",
    "healthy-kids-world-nutrition.html"
  ];
  for (const page of pages) {
    assert.ok(fs.existsSync(path.join(root, page)), "missing learning page: " + page);
    assert.ok(script.includes(page), "Education submenu must link to " + page);
  }
  assert.match(script, /education-kids-world-category/);
  assert.match(script, /Overview/);
});


test("language switcher uses disclosure semantics and keeps hidden links out of keyboard navigation", () => {
  const root = path.join(__dirname, "..");
  const script = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "assets/css/style.css"), "utf8");
  assert.match(script, /id="lang-toggle" aria-controls="lang-menu" aria-expanded="false"/);
  assert.doesNotMatch(script, /role="menu"|setAttribute\("role", "menuitem"\)/);
  assert.match(script, /e\.key === "Escape" && menuEl && menuEl\.classList\.contains\("is-open"\)[\s\S]*?closeMenu\(\);\s*toggleBtn\.focus\(\);/);
  assert.match(css, /\.language-menu\s*\{[\s\S]*?visibility:\s*hidden;/);
  assert.match(css, /\.language-menu\.is-open\s*\{[\s\S]*?visibility:\s*visible;/);
});


test("language options are action buttons and return focus to the disclosure toggle", () => {
  const root = path.join(__dirname, "..");
  const script = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "assets/css/style.css"), "utf8");
  assert.match(script, /document\.createElement\("button"\)[\s\S]*?item\.type = "button"/);
  assert.match(script, /querySelectorAll\("button\[data-lang\]"\)/);
  assert.match(script, /setAttribute\("aria-pressed", active \? "true" : "false"\)/);
  assert.match(script, /setLanguage\(lang\.code\);\s*closeMenu\(\);\s*toggleBtn\.focus\(\);/);
  assert.match(css, /\.language-menu button\s*\{[\s\S]*?width:\s*100%;[\s\S]*?cursor:\s*pointer;/);
});


test("language toggle accessible name is translated in all supported languages", () => {
  const root = path.join(__dirname, "..");
  const script = fs.readFileSync(path.join(root, "js/i18n.js"), "utf8");
  const dictionaries = fs.readFileSync(path.join(root, "js/i18n/translations.js"), "utf8");
  assert.doesNotMatch(script, /data-i18n-aria-label="a11y\.changeLanguage"/);
  assert.match(script, /aria-label="EN, Change language"/);
  assert.match(script, /toggleBtn\.setAttribute\("aria-label", lang\.short \+ ", " \+ changeLanguageLabel\)/);
  for (const phrase of ["切换语言", "言語を変更", "언어 변경"]) {
    assert.ok(dictionaries.includes(phrase), "missing translated language-toggle label: " + phrase);
  }
});


test("Healthy Kids World is added to the Education dropdown and has a public landing page", () => {
  const root = path.join(__dirname, "..");
  const script = fs.readFileSync(path.join(root, "js/main.js"), "utf8");
  const page = fs.readFileSync(path.join(root, "healthy-kids-world.html"), "utf8");
  assert.match(script, /education-kids-world-link/);
  assert.match(script, /Healthy Kids World/);
  assert.match(script, /\.\.\/healthy-kids-world\.html/);
  assert.match(page, /<title>Healthy Kids World \| Health Management<\/title>/);
  assert.match(page, /Core learning resources available/);
  assert.match(page, /5 animation storyboards and short silent browser previews/);
});


test("Healthy Kids World catalogue exposes video and PDF learning formats without pretending checkout is live", () => {
  const root = path.join(__dirname, "..");
  const landing = fs.readFileSync(path.join(root, "healthy-kids-world.html"), "utf8");
  const store = fs.readFileSync(path.join(root, "healthy-kids-world-store.html"), "utf8");
  const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  assert.ok(landing.includes('href="healthy-kids-world-store.html"'));
  assert.match(store, /data-filter="video"/);
  assert.match(store, /data-filter="pdf"/);
  assert.match(store, /Storyboard \+ silent preview/);
  assert.match(store, /Story-based e-book/);\n  assert.match(store, /Printable worksheet/);\n  assert.match(store, /full narrated videos are still in production/i);\n  assert.doesNotMatch(store, /Illustrated PDF|5 original animation videos|5 children.s workbooks/);
  assert.match(store, /sales are not open yet/i);
  assert.match(store, /account-authorised downloads/i);
  assert.ok(sitemap.includes("healthy-kids-world-store.html"));
});


test("Healthy Kids World provides purchase, private asset upload and customer library entry points", () => {
  const root = path.join(__dirname, "..");
  const store = fs.readFileSync(path.join(root, "healthy-kids-world-store.html"), "utf8");
  const storeScript = fs.readFileSync(path.join(root, "js/healthy-kids-store.js"), "utf8");
  const library = fs.readFileSync(path.join(root, "my-learning.html"), "utf8");
  const libraryScript = fs.readFileSync(path.join(root, "js/my-learning.js"), "utf8");
  const admin = fs.readFileSync(path.join(root, "healthy-kids-admin.html"), "utf8");
  const adminScript = fs.readFileSync(path.join(root, "js/healthy-kids-admin.js"), "utf8");
  const auth = fs.readFileSync(path.join(root, "js/auth.js"), "utf8");
  assert.match(store, /hkw-store-products/);
  assert.match(storeScript, /create-checkout-session/);
  assert.match(storeScript, /healthy-kids-world/);
  assert.match(library, /My Learning Library/);
  assert.match(libraryScript, /\/digital\/library/);
  assert.match(libraryScript, /\/payments\/orders/);
  assert.match(admin, /Learning Asset Manager/);
  assert.match(adminScript, /\/digital\/admin\/upload-url/);
  assert.match(adminScript, /\/digital\/admin\/assets/);
  assert.match(auth, /My Learning/);
  assert.match(auth, /Learning Asset Manager/);
});
