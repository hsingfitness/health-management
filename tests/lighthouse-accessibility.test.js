const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

function read(relativePath) {
    return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function luminance(hex) {
    const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
    const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

test("cart drawer uses a valid dialog container", () => {
    const cart = read("js/cart.js");
    assert.match(cart, /drawerEl = document\.createElement\("div"\)/);
    assert.match(cart, /drawerEl\.setAttribute\("role", "dialog"\)/);
    assert.doesNotMatch(cart, /createElement\("aside"\)[\s\S]{0,180}setAttribute\("role", "dialog"\)/);
});

test("homepage hero and system diagram use a clear semantic heading hierarchy", () => {
    const html = read("index.html");
    assert.equal((html.match(/<h1\b/g) || []).length, 1, "homepage should have one primary heading");
    assert.match(html, /<section id="hero" class="health-hero">[\s\S]*?<h1>Same food\. Different effects\.<\/h1>/);
    assert.match(html, /<h2 id="system-flow-heading">AI-Powered Health Monitoring and Analysis System<\/h2>/);
    assert.match(html, /<section id="journey">[\s\S]*?<h2>Choose Your Health Journey<\/h2>/);
});

test("Health Services status text meets WCAG AA normal-text contrast", () => {
    const css = read("assets/css/health-services-visual.css");
    const foreground = css.match(/\.hs-future \.hs-status\s*\{[^}]*color:\s*(#[0-9a-fA-F]{6})/);
    const background = css.match(/\.hs-future \.hs-status\s*\{[^}]*background:\s*(#[0-9a-fA-F]{6})/);
    assert.ok(foreground, "future status foreground colour should be explicit");
    assert.ok(background, "future status background colour should be explicit");
    const values = [luminance(foreground[1]), luminance(background[1])].sort((a, b) => b - a);
    const contrast = (values[0] + 0.05) / (values[1] + 0.05);
    assert.ok(contrast >= 4.5, "contrast ratio was " + contrast.toFixed(2));
});
