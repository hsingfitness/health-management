const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const contact = fs.readFileSync(path.join(__dirname, "..", "js", "contact.js"), "utf8");

test("contact form requires an explicit provider success flag even for HTTP 200", () => {
    assert.match(contact, /!response\.ok \|\| !data \|\| data\.success !== true/);
    assert.match(contact, /formatProviderMessage\(data\)/);
});

test("contact form surfaces nested provider error messages", () => {
    assert.match(contact, /body\.message/);
    assert.match(contact, /data\.message/);
    assert.match(contact, /errorMessage/);
});

test("contact form resets only after explicit success validation", () => {
    const successCheck = contact.indexOf("data.success !== true");
    const reset = contact.indexOf("contactForm.reset()");
    assert.ok(successCheck >= 0);
    assert.ok(reset > successCheck);
});
