const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "js", "admin.js"), "utf8");

test("order item quantities are escaped before HTML rendering", () => {
    assert.match(source, /escapeHtml\(i\.qty\)/);
});

test("CSV preview row numbers are escaped before HTML rendering", () => {
    assert.match(source, /escapeHtml\(row\.row_number\)/);
});
