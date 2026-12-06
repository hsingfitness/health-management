const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const contact = fs.readFileSync(path.join(__dirname, "..", "js", "contact.js"), "utf8");

test("contact form sends enquiries to the protected backend endpoint", () => {
    assert.match(contact, /fetch\(API_BASE \+ "\/contact"/);
    assert.match(contact, /"Content-Type": "application\/json"/);
    assert.match(contact, /JSON\.stringify\(\{/);
    assert.doesNotMatch(contact, /api\.web3forms\.com|access_key/);
});

test("contact form surfaces backend validation errors", () => {
    assert.match(contact, /if \(!response\.ok\)/);
    assert.match(contact, /formatErrorDetail\(data && data\.detail\)/);
});

test("contact form resets only after the backend confirms success", () => {
    const successCheck = contact.indexOf("if (!response.ok)");
    const reset = contact.indexOf("contactForm.reset()");
    assert.ok(successCheck >= 0);
    assert.ok(reset > successCheck);
});
