const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");

function htmlFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return [];
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory()
      ? htmlFiles(fullPath)
      : fullPath.endsWith(".html") ? [fullPath] : [];
  });
}

test("all HTML pages declare a device-width viewport", () => {
  for (const file of htmlFiles(ROOT)) {
    const html = fs.readFileSync(file, "utf8");
    assert.match(
      html,
      /<meta\s+name=["']viewport["']\s+content=["'][^"']*width=device-width/i,
      path.relative(ROOT, file) + " needs a responsive viewport"
    );
  }
});

test("pages with primary navigation provide a mobile navigation toggle", () => {
  for (const file of htmlFiles(ROOT)) {
    const html = fs.readFileSync(file, "utf8");
    if (!/<nav\b/i.test(html)) continue;
    assert.match(html, /class=["'][^"']*nav-toggle/i, path.relative(ROOT, file));
    assert.match(html, /aria-expanded=["']false["']/i, path.relative(ROOT, file));
  }
});

test("shared styles constrain embedded media to the available mobile width", () => {
  const css = fs.readFileSync(path.join(ROOT, "assets/css/style.css"), "utf8");
  assert.match(css, /img,\s*video,\s*canvas,\s*iframe\s*\{\s*max-width:\s*100%;/);
  assert.match(css, /@media\s*\(\s*max-width\s*:/);
});
