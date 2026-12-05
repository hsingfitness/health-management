const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const home = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const translations = fs.readFileSync(path.join(__dirname, "..", "js", "i18n", "translations.js"), "utf8");
const payments = fs.readFileSync(path.join(__dirname, "..", "backend", "app", "routers", "payments.py"), "utf8");

test("plan prices clearly identify USD before checkout", () => {
    assert.match(home, /One off — US\$200/);
    assert.match(home, /Upgrade — US\$100/);
    assert.match(payments, /"currency": "usd"/);
});

test("Chinese, Japanese and Korean plan prices also identify USD", () => {
    assert.equal((translations.match(/journey\.card2\.cta": "[^"]*US\$200/g) || []).length, 3);
    assert.equal((translations.match(/journey\.card3\.cta": "[^"]*US\$100/g) || []).length, 3);
});
