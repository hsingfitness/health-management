const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const home = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const translations = fs.readFileSync(path.join(__dirname, "..", "js", "i18n", "translations.js"), "utf8");
const payments = fs.readFileSync(path.join(__dirname, "..", "backend", "app", "routers", "payments.py"), "utf8");

test("checkout currency is explicit and retired homepage prices are not advertised", () => {
    assert.match(payments, /"currency": "usd"/);
    assert.doesNotMatch(home, /One off — US\$200|Upgrade — US\$100/);
    assert.ok(translations.length > 0, "translation dictionary should be loaded");
});
