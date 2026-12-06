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


test("all visible text inside inline SVG illustrations has translation keys", () => {
    const illustrationPages = [
        "index.html",
        "marketplace.html",
        "fitness/strength.html",
        "fitness/control.html",
        "fitness/power.html"
    ];
    const missing = [];

    for (const page of illustrationPages) {
        const html = fs.readFileSync(path.join(ROOT, page), "utf8");
        for (const svg of html.matchAll(/<svg\b[\s\S]*?<\/svg>/gi)) {
            for (const label of svg[0].matchAll(/<(?:text|title|desc)\b([^>]*)>/gi)) {
                if (!/\bdata-i18n=/.test(label[1])) {
                    missing.push(page + ": " + label[0]);
                }
            }
        }
    }

    assert.deepEqual(missing, []);
});

test("every SVG illustration translation key exists in all supported languages", () => {
    const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");
    const keys = [...new Set([...translations.matchAll(/"(art\.(?:home|market|strength|control|power)\.[^"]+)":/g)].map((match) => match[1]))];

    assert.ok(keys.length > 0, "Expected SVG illustration translation keys");
    for (const key of keys) {
        const occurrences = translations.split('"' + key + '":').length - 1;
        assert.equal(occurrences, 3, key + " must have Chinese, Japanese and Korean translations");
    }
});

test("education and fitness pathway pages exist and expose the three fitness foundations", () => {
 const education=fs.readFileSync(path.join(ROOT,"education.html"),"utf8");
 const fitness=fs.readFileSync(path.join(ROOT,"fitness/index.html"),"utf8");
 assert.match(education,/href="fitness\/index\.html"/);
 for(const target of ["strength.html","control.html","power.html"]) assert.match(fitness,new RegExp('href="'+target+'"'));
 for(const page of ["index.html","marketplace.html","contact.html","fitness/strength.html","fitness/control.html","fitness/power.html"]){
  const html=fs.readFileSync(path.join(ROOT,page),"utf8");
  assert.match(html,/data-i18n="nav\.education"/,page);
  assert.match(html,/data-i18n="nav\.fitnessOverview"/,page);
 }
});

test("Education and Fitness pathway copy is translated in every supported language", () => {
 const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");
 const pages = ["education.html", "fitness/index.html"];
 const keys = new Set();
 for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  for (const match of html.matchAll(/data-i18n="([^"]+)"/g)) keys.add(match[1]);
 }
 for (const key of keys) {
  const occurrences = translations.split(JSON.stringify(key) + ":").length - 1;
  assert.equal(occurrences, 3, key + " must have Chinese, Japanese and Korean translations");
 }
});

test("every static translation key used by the website exists in all supported languages", () => {
 const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");
 const keys = new Set();
 for (const file of walk(ROOT).filter((item) => item.endsWith(".html"))) {
  const html = fs.readFileSync(file, "utf8");
  for (const match of html.matchAll(/data-i18n(?:-placeholder|-aria-label|-title)?="([^"]+)"/g)) keys.add(match[1]);
 }
 for (const key of keys) {
  const occurrences = translations.split(JSON.stringify(key) + ":").length - 1;
  assert.equal(occurrences, 3, key + " must have Chinese, Japanese and Korean translations");
 }
});

test("language engine translates dynamically rendered content and accessible labels", () => {
 const runtime = fs.readFileSync(path.join(ROOT, "js/i18n.js"), "utf8");
 assert.match(runtime, /MutationObserver/);
 assert.match(runtime, /translateElements\(node, dict, getLanguage\(\)\)/);
 assert.match(runtime, /data-i18n-aria-label/);
 assert.match(runtime, /data-i18n-title/);
});

test("admin operator tools provide searchable staff records and visible permission feedback", () => {
 const html = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8");
 const script = fs.readFileSync(path.join(ROOT, "js/admin.js"), "utf8");
 assert.match(html, /id="operator-search"/);
 assert.match(html, /id="operator-status"/);
 assert.match(html, /aria-controls="tab-operators"/);
 assert.match(script, /function filterOperators/);
 assert.match(script, /admin\.operator\.saved/);
 assert.match(script, /admin\.operator\.saveFailed/);
 assert.match(script, /box\.disabled = true/);
});


test("Education presents the six connected prevention and health learning pillars", () => {
 const html = fs.readFileSync(path.join(ROOT, "education.html"), "utf8");
 const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");
 const keys = [
  "education.publicHealth.title",
  "education.foodSafety.title",
  "education.oral.title",
  "education.detox.title",
  "education.fitness.title",
  "education.nutrition.title",
  "education.foundation.title",
  "education.foundation.body"
 ];
 for (const key of keys) {
  assert.match(html, new RegExp('data-i18n="' + key.replaceAll(".", "\\\\.") + '"'), key + " is used on Education");
  assert.equal(translations.split(JSON.stringify(key) + ":").length - 1, 3, key + " must be translated into Chinese, Japanese and Korean");
 }
 assert.match(html, /liver, kidneys, lungs and digestive system/);
 assert.match(html, /water activity, time, temperature, handling, cooling and storage/);
});
