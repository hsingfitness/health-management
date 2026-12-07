const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const adminJs = fs.readFileSync(path.join(__dirname, "..", "js", "admin.js"), "utf8");
const adminHtml = fs.readFileSync(path.join(__dirname, "..", "admin.html"), "utf8");

test("super-admin dashboard checks shared rate-limit configuration", () => {
    assert.match(adminJs, /await Promise\.all\(\[initSecurityStatus\(\), initOperationsOverview\(\)\]\)/);
    assert.match(adminJs, /authedRequest\("\/status"\)/);
    assert.match(adminJs, /status\.rate_limit_configured !== true/);
});

test("security configuration warning is rendered as text in an accessible alert", () => {
    assert.match(adminHtml, /id="security-config-warning"[^>]*role="alert"[^>]*hidden/);
    assert.match(adminJs, /notice\.textContent = "Security configuration warning:/);
    assert.doesNotMatch(adminJs, /notice\.innerHTML/);
});

test("security warning accurately describes the per-process fallback", () => {
    assert.match(adminJs, /Per-process request limits are active/);
    assert.match(adminJs, /not shared across API instances/);
    assert.match(adminJs, /reset when an instance restarts/);
    assert.match(adminJs, /RATE_LIMIT_REDIS_URL/);
});
