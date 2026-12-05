const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");

function walk(directory) {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        if (entry.name === ".git" || entry.name === "node_modules") return [];
        const fullPath = path.join(directory, entry.name);
        return entry.isDirectory() ? walk(fullPath) : [fullPath];
    });
}

function resolveLocalReference(fromFile, reference) {
    if (
        !reference ||
        reference.startsWith("#") ||
        /^(https?:|mailto:|tel:|javascript:|data:|\/\/)/i.test(reference)
    ) {
        return null;
    }

    const withoutQueryOrHash = decodeURIComponent(reference.split("#")[0].split("?")[0]);
    if (!withoutQueryOrHash) return null;

    let target = withoutQueryOrHash.startsWith("/")
        ? path.resolve(ROOT, "." + withoutQueryOrHash)
        : path.resolve(path.dirname(fromFile), withoutQueryOrHash);

    if (target === ROOT || target.endsWith(path.sep)) {
        target = path.join(target, "index.html");
    }

    assert.ok(
        target === ROOT || target.startsWith(ROOT + path.sep),
        `Local reference escapes the site root: ${reference} in ${path.relative(ROOT, fromFile)}`
    );

    return target;
}

test("all local HTML links and assets resolve to files in the site", () => {
    const htmlFiles = walk(ROOT).filter((file) => file.endsWith(".html"));
    const missing = [];

    for (const file of htmlFiles) {
        const html = fs.readFileSync(file, "utf8");
        for (const match of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
            const target = resolveLocalReference(file, match[1]);
            if (target && !fs.existsSync(target)) {
                missing.push(`${path.relative(ROOT, file)} -> ${match[1]}`);
            }
        }
    }

    assert.deepEqual(missing, []);
});

test("every image has an explicit alt attribute", () => {
    const htmlFiles = walk(ROOT).filter((file) => file.endsWith(".html"));
    const missing = [];

    for (const file of htmlFiles) {
        const html = fs.readFileSync(file, "utf8");
        for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
            if (!/\balt\s*=/.test(match[1])) {
                missing.push(path.relative(ROOT, file));
            }
        }
    }

    assert.deepEqual(missing, []);
});

test("sitemap lists public pages and private pages carry noindex metadata", () => {
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");

    assert.doesNotMatch(sitemap, /admin\.html|login\.html|signup\.html|assessment_member\.html|assessment_vip\.html|local-health-decrypt/);
    assert.match(sitemap, /https:\/\/hsingfitness\.github\.io\/health-management\//);

    const privatePages = [
        "admin.html",
        "login.html",
        "signup.html",
        "assessment_member.html",
        "assessment_vip.html",
        "tools/local-health-decrypt.html"
    ];
    for (const page of privatePages) {
        const html = fs.readFileSync(path.join(ROOT, page), "utf8");
        assert.match(html, /<meta name="robots" content="noindex, nofollow">/, page);
    }
});
