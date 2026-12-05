const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadAuth() {
    const window = {
        location: {
            href: "https://hsingfitness.github.io/health-management/login.html",
            pathname: "/health-management/login.html"
        }
    };
    const document = { addEventListener() {} };
    const context = { window, document, URL, URLSearchParams, console };
    vm.runInNewContext(
        fs.readFileSync(path.join(__dirname, "..", "js", "auth.js"), "utf8"),
        context,
        { filename: "js/auth.js" }
    );
    return context;
}

test("allows a relative destination inside the GitHub Pages project", () => {
    const context = loadAuth();
    assert.equal(
        context.safePostLoginRedirect("fitness/strength.html?level=beginner#start"),
        "/health-management/fitness/strength.html?level=beginner#start"
    );
});

test("rejects external, protocol-relative, and javascript redirects", () => {
    const context = loadAuth();
    assert.equal(context.safePostLoginRedirect("https://evil.example/login"), "index.html");
    assert.equal(context.safePostLoginRedirect("//evil.example/login"), "index.html");
    assert.equal(context.safePostLoginRedirect("javascript:alert(1)"), "index.html");
});

test("rejects paths outside the GitHub Pages project base", () => {
    const context = loadAuth();
    assert.equal(context.safePostLoginRedirect("/admin.html"), "index.html");
    assert.equal(context.safePostLoginRedirect("../admin.html"), "index.html");
    assert.equal(context.safePostLoginRedirect("/health-management/../admin.html"), "index.html");
});

test("rejects same-origin URLs containing embedded credentials", () => {
    const context = loadAuth();
    assert.equal(
        context.safePostLoginRedirect("https://attacker@hsingfitness.github.io/health-management/admin.html"),
        "index.html"
    );
});

test("defaults empty redirects to the site home page", () => {
    const context = loadAuth();
    assert.equal(context.safePostLoginRedirect(""), "index.html");
    assert.equal(context.safePostLoginRedirect(null), "index.html");
});
