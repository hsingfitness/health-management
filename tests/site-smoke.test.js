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

test("admin operations exposes a guarded manual service-status refresh with a last-checked time", () => {
    const html = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8");
    const script = fs.readFileSync(path.join(ROOT, "js/admin.js"), "utf8");

    assert.match(html, /id="ops-services-refresh-btn"[^>]*aria-controls="ops-services-updated"/);
    assert.match(script, /if \(operationsRefreshInProgress\) return;/);
    assert.match(script, /new Date\(\)\.toLocaleTimeString\(\)/);
    assert.match(script, /operationsRefreshButton\.addEventListener\("click", initOperationsOverview\)/);
});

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

    assert.doesNotMatch(sitemap, /admin\.html|account\.html|login\.html|signup\.html|assessment_member\.html|assessment_vip\.html|local-health-decrypt/);
    assert.match(sitemap, /https:\/\/hsingfitness\.github\.io\/health-management\//);
    assert.match(sitemap, /https:\/\/hsingfitness\.github\.io\/health-management\/health-services\.html/);
    const healthServices = fs.readFileSync(path.join(ROOT, "health-services.html"), "utf8");
    assert.match(healthServices, /<link rel="canonical" href="https:\/\/hsingfitness\.github\.io\/health-management\/health-services\.html">/);
    assert.match(healthServices, /<meta property="og:url"/);
    assert.doesNotMatch(healthServices, /<meta name="robots" content="noindex, nofollow">/);

    const privatePages = [
        "admin.html",
        "account.html",
        "login.html",
        "signup.html",
        "assessment_member.html",
        "assessment_vip.html",
        "tools/local-health-decrypt.html",
        "education.html",
        "education-membership.html",
        "fitness/index.html",
        "fitness/strength.html",
        "fitness/control.html",
        "fitness/power.html"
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

test("Education nests Healthy Kids World with exactly five dedicated topic links", () => {
 const main = fs.readFileSync(path.join(ROOT,"js/main.js"),"utf8");
 const expectedPages = [
  "healthy-kids-world-food-safety.html",
  "healthy-kids-world-oral-healthcare.html",
  "healthy-kids-world-internal-detoxification.html",
  "healthy-kids-world-fitness.html",
  "healthy-kids-world-nutrition.html"
 ];
 assert.match(main,/education-kids-world-category/);
 assert.match(main,/Healthy Kids World/);
 for (const page of expectedPages) {
  assert.ok(fs.existsSync(path.join(ROOT,page)), "missing topic page " + page);
  assert.ok(main.includes(page), "submenu must link to " + page);
 }
 assert.match(main,/education-submenu-options-/);
 assert.match(main,/item\.classList\.add\("is-open"\)/);
 assert.match(main,/closeFitnessFlyout/);
 assert.match(main,/Keep the mobile navigation open while the user moves through menu levels/);
 assert.match(main,/activateOnSpace = function/);
 assert.match(main,/event\.key === " "/);
 assert.match(main,/aria-controls/);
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


test("mobile navigation toggle identifies its controlled navigation and supports Escape", () => {
 const main = fs.readFileSync(path.join(ROOT, "js/main.js"), "utf8");
 assert.match(main, /mainNav\.id = mainNav\.id \|\| "primary-navigation"/);
 assert.match(main, /navToggle\.setAttribute\("aria-controls", mainNav\.id\)/);
 assert.match(main, /event\.key !== "Escape" \|\| !mainNav\.classList\.contains\("nav-open"\)/);
 assert.match(main, /navToggle\.focus\(\)/);
});


test("homepage declares a canonical URL and complete social preview metadata", () => {
 const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
 const canonical = "https://hsingfitness.github.io/health-management/";
 assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'));
 assert.ok(html.includes('<meta property="og:url" content="' + canonical + '">'));
 assert.ok(html.includes('<meta name="twitter:title" content="Health Management | Everyday Health, Explained">'));
 assert.ok(html.includes('<meta name="twitter:description" content="Practical health education across nutrition, sleep, movement and everyday environments.">'));
});

test("public assessment, marketplace and contact pages have canonical and social metadata", () => {
 const pages = [
  ["assessment.html", "assessment.html", "One-off Health Information | Health Management"],
  ["marketplace.html", "marketplace.html", "Marketplace | Health Management"],
  ["contact.html", "contact.html", "Contact | Health Management"]
 ];
 for (const [file, slug, title] of pages) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const url = "https://hsingfitness.github.io/health-management/" + slug;
  assert.ok(html.includes('<link rel="canonical" href="' + url + '">'), file + " canonical URL");
  assert.ok(html.includes('<meta property="og:url" content="' + url + '">'), file + " Open Graph URL");
  assert.ok(html.includes('<meta name="twitter:title" content="' + title + '">'), file + " Twitter title");
  assert.match(html, /<meta name="twitter:description" content="[^"]+">/, file + " Twitter description");
 }
});


test("public legal pages have canonical, Open Graph and Twitter metadata", () => {
 const pages = [
  ["legal/privacy-policy.html", "legal/privacy-policy.html", "Privacy Policy | Health Management"],
  ["legal/terms-of-service.html", "legal/terms-of-service.html", "Terms of Service | Health Management"],
  ["legal/disclaimer.html", "legal/disclaimer.html", "Disclaimer | Health Management"]
 ];
 for (const [file, slug, title] of pages) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const url = "https://hsingfitness.github.io/health-management/" + slug;
  assert.ok(html.includes('<link rel="canonical" href="' + url + '">'), file + " canonical URL");
  assert.ok(html.includes('<meta property="og:url" content="' + url + '">'), file + " Open Graph URL");
  assert.ok(html.includes('<meta property="og:title" content="' + title + '">'), file + " Open Graph title");
  assert.ok(html.includes('<meta name="twitter:card" content="summary">'), file + " Twitter card");
  assert.ok(html.includes('<meta name="twitter:title" content="' + title + '">'), file + " Twitter title");
  assert.match(html, /<meta name="description" content="[^"]+">/, file + " description");
  assert.match(html, /<meta name="twitter:description" content="[^"]+">/, file + " Twitter description");
 }
});


test("contact page uses a single semantic level-one page heading", () => {
 const html = fs.readFileSync(path.join(ROOT, "contact.html"), "utf8");
 const css = fs.readFileSync(path.join(ROOT, "assets/css/contact-experience.css"), "utf8");
 assert.match(html, /<h1 data-i18n="contact.heading">Contact us<\/h1>/);
 assert.equal((html.match(/<h1\b/gi) || []).length, 1);
 assert.match(css, /\.contact-section > h1\s*\{/);
});




test("public pages have one main heading, descriptive image alternatives and working local links", () => {
 const pages = [
  "404.html",
  "assessment.html",
  "contact.html",
  "health-services.html",
  "index.html",
  "legal/disclaimer.html",
  "legal/privacy-policy.html",
  "legal/terms-of-service.html",
  "marketplace.html"
 ];
 for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  assert.equal((html.match(/<h1\b/gi) || []).length, 1, page + " must have exactly one H1");
  for (const image of html.matchAll(/<img\b([^>]*)>/gi)) {
   assert.match(image[1], /\balt\s*=\s*["'][^"']*["']/, page + " images must declare alternative text");
  }
  for (const link of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
   const href = link[1].trim();
   if (!href || href.startsWith("#") || /^(?:https?:|mailto:|tel:|javascript:|data:)/i.test(href)) continue;
   const local = href.split("#")[0].split("?")[0];
   if (!local) continue;
   const decoded = decodeURIComponent(local);
   const target = path.resolve(ROOT, decoded.startsWith("/") ? decoded.slice(1) : path.dirname(page), decoded.startsWith("/") ? "" : decoded);
   assert.ok(target === ROOT || target.startsWith(ROOT + path.sep), page + " link must stay within the site");
   const resolved = fs.existsSync(target) && fs.statSync(target).isDirectory() ? path.join(target, "index.html") : target;
   assert.ok(fs.existsSync(resolved), page + " has a missing local link: " + href);
  }
 }
});

test("public pages provide a translated keyboard skip link to the main landmark", () => {
 const pages = [
  "index.html",
  "assessment.html",
  "contact.html",
  "health-services.html",
  "marketplace.html",
  "legal/privacy-policy.html",
  "legal/terms-of-service.html",
  "legal/disclaimer.html",
  "404.html"
 ];
 for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  assert.match(html, /<a class="skip-link" href="#main-content"/, page + " skip link");
  assert.match(html, /<main id="main-content" tabindex="-1"/, page + " focusable main landmark");
  if (page !== "404.html") assert.match(html, /data-i18n="a11y\.skipToMain"/, page + " translated skip label");
 }
 const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");
 assert.equal(translations.split('"a11y.skipToMain":').length - 1, 3, "Chinese, Japanese and Korean labels must exist");
});

test("member-facing pages provide keyboard skip links to focusable main landmarks", () => {
 const pages = [
  ["education-membership.html", "main-content"],
  ["education.html", "education-content"],
  ["fitness/index.html", "education-content"],
  ["fitness/strength.html", "education-content"],
  ["fitness/control.html", "education-content"],
  ["fitness/power.html", "education-content"],
  ["login.html", "main-content"],
  ["signup.html", "main-content"]
 ];
 for (const [page, target] of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  assert.ok(html.includes('<a class="skip-link" href="#' + target + '" data-i18n="a11y.skipToMain">'), page + " skip link");
  assert.ok(html.includes('<main id="' + target + '" tabindex="-1"'), page + " focusable main target");
 }
});

test("free, member and VIP assessment pages provide skip links to focusable main content", () => {
 for (const page of ["assessment_free.html", "assessment_member.html", "assessment_vip.html"]) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  assert.ok(html.includes('<a class="skip-link" href="#main-content" data-i18n="a11y.skipToMain">'), page + " skip link");
  assert.ok(html.includes('<main id="main-content" tabindex="-1"'), page + " focusable main target");
 }
});

test("login and signup pages use semantic H1 headings without changing auth controls", () => {
 const login = fs.readFileSync(path.join(ROOT, "login.html"), "utf8");
 const signup = fs.readFileSync(path.join(ROOT, "signup.html"), "utf8");
 const css = fs.readFileSync(path.join(ROOT, "assets/css/account-access-visual.css"), "utf8");
 assert.match(login, /<h1 data-i18n="auth.loginTitle">Account Sign In<\/h1>/);
 assert.match(signup, /<h1 data-i18n="auth.signupTitle">Create Account<\/h1>/);
 assert.equal((login.match(/<h1\b/gi) || []).length, 1);
 assert.equal((signup.match(/<h1\b/gi) || []).length, 1);
 assert.match(css, /\.login-form h1\s*\{/);
});

test("links opened in a new tab use noopener protection", () => {
 for (const file of walk(ROOT).filter((item) => item.endsWith(".html"))) {
  const html = fs.readFileSync(file, "utf8");
  for (const anchor of html.matchAll(/<a\b([^>]*)>/gi)) {
   const attrs = anchor[1];
   if (!/\btarget=["']_blank["']/i.test(attrs)) continue;
   assert.match(attrs, /\brel=["'][^"']*\bnoopener\b[^"']*["']/i, path.relative(ROOT, file) + " has an unsafe new-tab link");
  }
 }
});

test("customer forms provide accessible labels for every user-entered field", () => {
 const pages = [
  "assessment.html",
  "assessment_free.html",
  "assessment_member.html",
  "assessment_vip.html",
  "contact.html",
  "login.html",
  "signup.html"
 ];
 for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  const labelledIds = new Set();
  for (const label of html.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/gi)) {
   const forId = (label[1].match(/\bfor=["']([^"']+)["']/i) || [])[1];
   const nested = label[2].match(/<(?:input|select|textarea)\b([^>]*)>/i);
   const nestedId = nested ? (nested[1].match(/\bid=["']([^"']+)["']/i) || [])[1] : null;
   if (forId) labelledIds.add(forId);
   if (nestedId) labelledIds.add(nestedId);
  }
  for (const control of html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)) {
   const attrs = control[2];
   const type = (attrs.match(/\btype=["']([^"']+)["']/i) || [])[1] || "";
   if (/^(?:hidden|submit|button|reset)$/i.test(type)) continue;
   const id = (attrs.match(/\bid=["']([^"']+)["']/i) || [])[1];
   const hasAriaName = /\baria-label\s*=|\baria-labelledby\s*=/.test(attrs);
   assert.ok(hasAriaName || (id && labelledIds.has(id)), page + " has an input without an associated label");
  }
 }
});

test("HTML pages have unique IDs and valid static accessibility references", () => {
 const htmlFiles = walk(ROOT).filter((file) => file.endsWith(".html"));
 const failures = [];
 for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map((match) => match[1]);
  const idSet = new Set(ids);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  for (const id of duplicates) failures.push(path.relative(ROOT, file) + " has duplicate id: " + id);

  for (const match of html.matchAll(/\b(?:aria-labelledby|aria-describedby|aria-owns|for)=["']([^"']+)["']/gi)) {
   for (const id of match[1].trim().split(/\s+/)) {
    if (id && !idSet.has(id)) failures.push(path.relative(ROOT, file) + " references missing element id: " + id);
   }
  }

  for (const match of html.matchAll(/\bhref=["']#([^"']+)["']/gi)) {
   const fragment = decodeURIComponent(match[1]);
   if (fragment && fragment !== "!" && !idSet.has(fragment)) {
    failures.push(path.relative(ROOT, file) + " links to missing fragment: #" + fragment);
   }
  }
 }
 assert.deepEqual(failures, []);
});

test("every sitemap page has matching canonical metadata and a useful search description", () => {
 const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
 const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
 assert.ok(urls.length > 0, "Sitemap must list public pages");

 for (const url of urls) {
  const parsed = new URL(url);
  assert.equal(parsed.origin, "https://hsingfitness.github.io", "Sitemap URLs must use the production host");
  const relative = parsed.pathname.replace(/^\/health-management\/?/, "") || "index.html";
  const page = relative.endsWith("/") ? relative + "index.html" : relative;
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  const canonical = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
  assert.ok(canonical, page + " must declare a canonical URL");
  assert.equal(canonical[1], url, page + " canonical URL must match the sitemap");
  assert.equal((html.match(/<title>/gi) || []).length, 1, page + " must have exactly one title");
  const description = html.match(/<meta\s+name=(["'])description\1\s+content=(["'])(.*?)\2/i);
  assert.ok(description && description[3].trim().length >= 40, page + " needs a descriptive meta description");
  assert.doesNotMatch(html, /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']/i, page + " is listed publicly and must not be noindex");
 }
});

test("active navigation links expose the current page to assistive technology", () => {
 const main = fs.readFileSync(path.join(ROOT, "js/main.js"), "utf8");
 assert.match(main, /link\.classList\.add\("active"\);\s*link\.setAttribute\("aria-current", "page"\);/);
});


test("sitemap pages provide consistent Open Graph and Twitter sharing metadata", () => {
 const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
 const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
 const readMeta = (html, attribute, key) => {
  const pattern = new RegExp('<meta\\s+' + attribute + '="' + key + '"\\s+content="([^"]*)"', "i");
  const match = html.match(pattern);
  return match ? match[1] : null;
 };
 for (const url of urls) {
  const parsed = new URL(url);
  const relative = parsed.pathname.replace(/^\/health-management\/?/, "") || "index.html";
  const page = relative.endsWith("/") ? relative + "index.html" : relative;
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  const ogUrl = readMeta(html, "property", "og:url");
  const ogTitle = readMeta(html, "property", "og:title");
  const ogDescription = readMeta(html, "property", "og:description");
  const twitterTitle = readMeta(html, "name", "twitter:title");
  const twitterDescription = readMeta(html, "name", "twitter:description");
  assert.equal(ogUrl, url, page + " Open Graph URL must match its sitemap URL");
  assert.ok(ogTitle && ogTitle.trim().length >= 10, page + " needs an Open Graph title");
  assert.ok(ogDescription && ogDescription.trim().length >= 40, page + " needs an Open Graph description");
  assert.equal(twitterTitle, ogTitle, page + " Twitter title should match Open Graph title");
  assert.equal(twitterDescription, ogDescription, page + " Twitter description should match Open Graph description");
 }
});

test("above-the-fold hero illustrations are prioritized and reserve their layout space", () => {
 const expected = [
  ["index.html", "hero-systems-image"],
  ["marketplace.html", "marketplace-hero-art"]
 ];
 for (const [page, className] of expected) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  const image = [...html.matchAll(/<img\b([^>]*)>/gi)].find((match) => match[1].includes(className));
  assert.ok(image, page + " must include its hero illustration");
  assert.match(image[1], /\bfetchpriority=["']high["']/i, page + " hero image should have high fetch priority");
  assert.match(image[1], /\bloading=["']eager["']/i, page + " hero image should load eagerly");
  assert.match(image[1], /\bwidth=["']\d+["']/i, page + " hero image needs a width");
  assert.match(image[1], /\bheight=["']\d+["']/i, page + " hero image needs a height");
 }
});


test("admin dashboard provides a keyboard skip link to its focusable main landmark", () => {
 const html = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8");
 assert.ok(html.includes('<a class="skip-link" href="#main-content" data-i18n="a11y.skipToMain">'));
 assert.ok(html.includes('<main id="main-content" tabindex="-1" class="admin-page">'));
 assert.ok(html.includes('assets/css/accessibility-navigation.css'));
});


test("shared navigation script leaves form validation to dedicated form handlers", () => {
 const main = fs.readFileSync(path.join(ROOT, "js/main.js"), "utf8");
 const contact = fs.readFileSync(path.join(ROOT, "js/contact.js"), "utf8");
 const auth = fs.readFileSync(path.join(ROOT, "js/auth.js"), "utf8");
 assert.ok(!main.includes('document.querySelector("form")'));
 assert.ok(!main.includes('alert("Please enter a valid email address.'));
 assert.ok(contact.includes('contactForm.addEventListener("submit"'));
 assert.ok(contact.includes("const emailPattern = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;"));
 assert.ok(auth.includes('getElementById("login-form")'));
 assert.ok(auth.includes('getElementById("signup-form")'));
});


test("assessment result scrolling respects reduced-motion preferences", () => {
 const assessment = fs.readFileSync(path.join(ROOT, "js/assessment.js"), "utf8");
 assert.ok(assessment.includes('window.matchMedia("(prefers-reduced-motion: reduce)")'));
 assert.ok(assessment.includes('behavior: reduceMotion ? "auto" : "smooth"'));
 assert.ok(assessment.includes('panel.scrollIntoView({'));
});

test("pages using the external Font Awesome stylesheet preconnect to its CDN", () => {
 const pages = ["index.html", "health-services.html"];
 for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  assert.ok(html.includes('<link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>'), page);
  assert.ok(html.includes('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css'), page);
 }
});


test("public pages expose valid, page-specific Schema.org structured data", () => {
 const expectations = [
  ["index.html", ["Organization", "WebSite", "WebPage"]],
  ["health-services.html", ["WebPage", "Service"]],
  ["marketplace.html", ["CollectionPage"]],
  ["assessment.html", ["WebPage"]],
  ["contact.html", ["ContactPage"]],
  ["legal/privacy-policy.html", ["WebPage"]],
  ["legal/terms-of-service.html", ["WebPage"]],
  ["legal/disclaimer.html", ["WebPage"]]
 ];
 for (const [page, expectedTypes] of expectations) {
  const html = fs.readFileSync(path.join(ROOT, page), "utf8");
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  assert.ok(match, page + " must include JSON-LD");
  const data = JSON.parse(match[1]);
  assert.equal(data["@context"], "https://schema.org", page);
  assert.ok(Array.isArray(data["@graph"]), page + " must use a JSON-LD graph");
  const types = data["@graph"].flatMap((node) => Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]]);
  for (const type of expectedTypes) assert.ok(types.includes(type), page + " missing " + type);
 }
 const education = fs.readFileSync(path.join(ROOT, "education.html"), "utf8");
 const memberAssessment = fs.readFileSync(path.join(ROOT, "assessment_member.html"), "utf8");
 const vipAssessment = fs.readFileSync(path.join(ROOT, "assessment_vip.html"), "utf8");
 assert.doesNotMatch(education, /application\/ld\+json/i);
 assert.doesNotMatch(memberAssessment, /application\/ld\+json/i);
 assert.doesNotMatch(vipAssessment, /application\/ld\+json/i);
});


test("marketplace primary navigation matches the homepage navigation order and destinations", () => {
 const readTopLevelLinks = (file) => {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/i);
  assert.ok(nav, file + " must include primary navigation");
  return [...nav[1].matchAll(/<li\b[^>]*>\s*<a\b[^>]*href=["']([^"']+)["']/gi)].map((match) => match[1]);
 };
 assert.deepEqual(readTopLevelLinks("marketplace.html"), readTopLevelLinks("index.html"));
});


test("admin integration panel reports private learning storage readiness", () => {
 const html = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8");
 const script = fs.readFileSync(path.join(ROOT, "js/admin.js"), "utf8");
 assert.match(html, /ops-digital-storage-status/);
 assert.match(html, /Private learning storage/);
 assert.match(script, /private_digital_storage_configured/);
});

test("Healthy Kids World lesson progress is browser-local and available on all five topics", () => {
    const progressScript = fs.readFileSync(path.join(ROOT, "js/hkw-progress.js"), "utf8");
    const pages = [
        "healthy-kids-world.html",
        "healthy-kids-world-food-safety.html",
        "healthy-kids-world-oral-healthcare.html",
        "healthy-kids-world-internal-detoxification.html",
        "healthy-kids-world-fitness.html",
        "healthy-kids-world-nutrition.html"
    ];

    assert.match(progressScript, /hkw\.learning-progress\.v1/);
    assert.match(progressScript, /window\.localStorage/);
    assert.match(progressScript, /catch \(error\)/);
    assert.match(progressScript, /Mark this lesson complete/);
    assert.match(progressScript, /Continue learning/);
    assert.doesNotMatch(progressScript, /fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/);

    for (const page of pages) {
        const html = fs.readFileSync(path.join(ROOT, page), "utf8");
        assert.match(html, /<script src="js\/hkw-progress\.js"><\/script>/, page);
    }

    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    assert.match(overview, /id="hkw-overview-progress"/);
    assert.match(overview, /not sent to an account or shared with the website/i);
});


test("Healthy Kids World offers five printable, child-friendly activity worksheets", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const worksheets = fs.readFileSync(path.join(ROOT, "healthy-kids-world-worksheets.html"), "utf8");
    const printScript = fs.readFileSync(path.join(ROOT, "js/hkw-worksheets.js"), "utf8");

    assert.match(overview, /healthy-kids-world-worksheets\.html/);
    assert.match(printScript, /window\.print\(\)/);
    assert.match(worksheets, /@media print/);
    assert.match(worksheets, /id="food-safety"/);
    assert.match(worksheets, /id="oral-care"/);
    assert.match(worksheets, /id="body-systems"/);
    assert.match(worksheets, /id="movement"/);
    assert.match(worksheets, /id="nutrition"/);
    assert.match(worksheets, /Parent and teacher note/);
    assert.match(worksheets, /does not recommend cleanses, fasting or detox products/);
    assert.doesNotMatch(worksheets, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
});


test("Healthy Kids World teacher resources provide five adaptable lesson guides", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const teacher = fs.readFileSync(path.join(ROOT, "healthy-kids-world-teacher-resources.html"), "utf8");
    const printScript = fs.readFileSync(path.join(ROOT, "js/hkw-teacher-resources.js"), "utf8");

    assert.match(overview, /healthy-kids-world-teacher-resources\.html/);
    assert.match(teacher, /property="og:url" content="https:\/\/hsingfitness\.github\.io\/health-management\/healthy-kids-world-teacher-resources\.html"/);
    assert.match(teacher, /@media print/);
    assert.match(printScript, /window\.print\(\)/);
    for (const id of ["guide-food", "guide-oral", "guide-body", "guide-fitness", "guide-nutrition"]) {
        assert.match(teacher, new RegExp('id="' + id + '"'));
    }
    assert.match(teacher, /Avoid suggesting that cleanses, fasting or detox products are needed/);
    assert.match(teacher, /Do not require children to handle or taste food/);
    assert.doesNotMatch(teacher, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
});


test("Healthy Kids World parent guide supports practical, safe family learning", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const worksheets = fs.readFileSync(path.join(ROOT, "healthy-kids-world-worksheets.html"), "utf8");
    const teacher = fs.readFileSync(path.join(ROOT, "healthy-kids-world-teacher-resources.html"), "utf8");
    const guide = fs.readFileSync(path.join(ROOT, "healthy-kids-world-parent-guide.html"), "utf8");
    const printScript = fs.readFileSync(path.join(ROOT, "js/hkw-parent-guide.js"), "utf8");

    assert.ok(overview.includes("healthy-kids-world-parent-guide.html"));
    assert.ok(worksheets.includes("healthy-kids-world-parent-guide.html"));
    assert.ok(teacher.includes("healthy-kids-world-parent-guide.html"));
    assert.ok(guide.includes('property="og:url" content="https://hsingfitness.github.io/health-management/healthy-kids-world-parent-guide.html"'));
    assert.ok(guide.includes("@media print"));
    assert.ok(guide.includes('id="hkw-print-parent-guide"'));
    assert.ok(printScript.includes("window.print()"));
    for (const phrase of ["Food safety", "Oral healthcare", "Body systems", "Fitness and movement", "Nutrition"]) {
        assert.ok(guide.toLowerCase().includes(phrase.toLowerCase()), "Parent guide missing " + phrase);
    }
    assert.ok(guide.includes("Our weekly healthy-habits tracker"));
    assert.ok(guide.includes("Children do not need cleanses, detox products or fasting routines"));
    assert.ok(guide.includes("Do not require tasting foods"));
    assert.ok(guide.includes("does not ask for a child's name, health details or online account"));
    assert.ok(!guide.includes("fetch(") && !guide.includes("XMLHttpRequest") && !guide.includes("sendBeacon"));
});

test("Healthy Kids World assessment pack covers five subjects and provides printable answer guidance", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const worksheets = fs.readFileSync(path.join(ROOT, "healthy-kids-world-worksheets.html"), "utf8");
    const teacher = fs.readFileSync(path.join(ROOT, "healthy-kids-world-teacher-resources.html"), "utf8");
    const parent = fs.readFileSync(path.join(ROOT, "healthy-kids-world-parent-guide.html"), "utf8");
    const pack = fs.readFileSync(path.join(ROOT, "healthy-kids-world-assessment-pack.html"), "utf8");
    const printScript = fs.readFileSync(path.join(ROOT, "js/hkw-assessment-pack.js"), "utf8");

    for (const page of [overview, worksheets, teacher, parent]) {
        assert.ok(page.includes("healthy-kids-world-assessment-pack.html"));
    }
    assert.ok(pack.includes('property="og:url" content="https://hsingfitness.github.io/health-management/healthy-kids-world-assessment-pack.html"'));
    assert.ok(pack.includes("@media print"));
    assert.ok(pack.includes('id="hkw-print-assessment"'));
    assert.ok(printScript.includes("window.print()"));
    for (const id of ["check-food", "check-oral", "check-body", "check-fitness", "check-nutrition", "adult-answer-guide"]) {
        assert.ok(pack.includes('id="' + id + '"'), "Assessment pack missing " + id);
    }
    for (const phrase of ["cross-contamination", "Lungs", "Kidneys", "Dancing", "different nutrients", "not to rank children"]) {
        assert.ok(pack.toLowerCase().includes(phrase.toLowerCase()), "Assessment pack missing " + phrase);
    }
    assert.ok(!/fetch\s*\(|XMLHttpRequest|sendBeacon/.test(pack));
});


test("Healthy Kids World completion certificate uses private local progress and a print-only award", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const assessment = fs.readFileSync(path.join(ROOT, "healthy-kids-world-assessment-pack.html"), "utf8");
    const certificate = fs.readFileSync(path.join(ROOT, "healthy-kids-world-certificate.html"), "utf8");
    const script = fs.readFileSync(path.join(ROOT, "js/hkw-certificate.js"), "utf8");
    assert.match(overview, /healthy-kids-world-certificate\.html/);
    assert.match(assessment, /healthy-kids-world-certificate\.html/);
    assert.match(certificate, /property="og:url" content="https:\/\/hsingfitness\.github\.io\/health-management\/healthy-kids-world-certificate\.html"/);
    assert.match(certificate, /@media print/);
    assert.match(certificate, /id="hkw-certificate-name"/);
    assert.match(certificate, /id="hkw-print-certificate"/);
    assert.match(certificate, /Progress is stored only in this browser/);
    assert.match(script, /hkw\.learning-progress\.v1/);
    assert.match(script, /window\.localStorage/);
    assert.match(script, /20 lessons/);
    assert.match(script, /window\.print\(\)/);
    assert.doesNotMatch(script, /fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/);
});

test("Healthy Kids World certificate is linked throughout the family and classroom resource journey", () => {
    for (const page of [
        "healthy-kids-world.html",
        "healthy-kids-world-worksheets.html",
        "healthy-kids-world-teacher-resources.html",
        "healthy-kids-world-parent-guide.html",
        "healthy-kids-world-assessment-pack.html"
    ]) {
        const html = fs.readFileSync(path.join(ROOT, page), "utf8");
        assert.match(html, /healthy-kids-world-certificate\.html/, page + " should link to the completion certificate");
    }
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.match(sitemap, /healthy-kids-world-certificate\.html/);
});


test("Healthy Kids World publishes five original, printable e-books with child-safe guidance", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-ebooks.html"), "utf8");
    const books = [
        ["healthy-kids-world-ebook-food-safety.html", "The Picnic Puzzle", "Food Preservation &amp; Safety Control"],
        ["healthy-kids-world-ebook-oral-health.html", "The Two-Minute Smile Mission", "Oral Healthcare"],
        ["healthy-kids-world-ebook-body-systems.html", "The Body's Busy Team", "Body Systems"],
        ["healthy-kids-world-ebook-fitness.html", "Move, Play, Rest", "Fitness"],
        ["healthy-kids-world-ebook-nutrition.html", "The Rainbow Lunchbox", "Nutrition"]
    ];

    assert.match(overview, /healthy-kids-world-ebooks\.html/);
    assert.match(library, /Five Original E-books/);
    assert.match(library, /healthy-kids-world-ebook-food-safety\.html/);
    for (const [page, title] of books) {
        const html = fs.readFileSync(path.join(ROOT, page), "utf8");
        assert.ok(html.includes(title), page + " should include its original title");
        assert.match(html, /<link rel="canonical"/);
        assert.match(html, /property="og:url"/);
        assert.match(html, /@media print/);
        assert.match(html, /YOUR TURN/);
        assert.match(html, /QUICK CHECK/);
        assert.match(html, /healthy-kids-world-ebooks\.html/);
        assert.doesNotMatch(html, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
        assert.ok((html.match(/class="chapter"/g) || []).length >= 4, page + " should contain four chapters");
    }
    assert.match(books.map(([page]) => fs.readFileSync(path.join(ROOT, page), "utf8")).join("\n"), /does not make food sterile/);
    assert.match(fs.readFileSync(path.join(ROOT, "healthy-kids-world-ebook-body-systems.html"), "utf8"), /not magic cleaning machines/);
    assert.match(fs.readFileSync(path.join(ROOT, "healthy-kids-world-ebook-fitness.html"), "utf8"), /Stop activity if you feel unwell/);
    assert.match(fs.readFileSync(path.join(ROOT, "healthy-kids-world-ebook-nutrition.html"), "utf8"), /Never share food when allergies/);
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    for (const [page] of books) assert.ok(sitemap.includes(page), "Sitemap missing " + page);
    assert.ok(sitemap.includes("healthy-kids-world-ebooks.html"));
});


test("Healthy Kids World provides five original animation storyboards and production scripts", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const pages = [
        ["healthy-kids-world-video-food-safety.html", "The Picnic Patrol", "Food Preservation &amp; Safety Control"],
        ["healthy-kids-world-video-oral-health.html", "Captain Tooth and the Plaque Patrol", "Oral Healthcare"],
        ["healthy-kids-world-video-body-systems.html", "The Body Systems Team", "Body Systems"],
        ["healthy-kids-world-video-fitness.html", "The Move-and-Play Adventure", "Fitness"],
        ["healthy-kids-world-video-nutrition.html", "The Rainbow Lunchbox Mission", "Nutrition"]
    ];
    assert.match(overview, /healthy-kids-world-videos\.html/);
    assert.match(library, /Five Animated Learning Videos/);
    assert.match(library, /scripts and storyboards prepared/);
    for (const [page, title] of pages) {
        const html = fs.readFileSync(path.join(ROOT, page), "utf8");
        assert.ok(html.includes(title), page + " should contain its original title");
        assert.match(html, /Scene-by-scene storyboard and narration/);
        assert.match(html, /Learning objective/);
        assert.match(html, /Production and safety notes/);
        assert.match(html, /@media print/);
        assert.match(html, /data-print-script/);
        assert.match(html, /js\/hkw-video-print\.js/);
        assert.doesNotMatch(html, /onclick\s*=/i);
        assert.doesNotMatch(html, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
        assert.ok((html.match(/<tr>/g) || []).length >= 5, page + " should contain five storyboard scenes");
    }
    const printScript = fs.readFileSync(path.join(ROOT, "js/hkw-video-print.js"), "utf8");
    assert.match(printScript, /addEventListener\("click"/);
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.ok(sitemap.includes("healthy-kids-world-videos.html"));
    for (const [page] of pages) assert.ok(sitemap.includes(page), "Sitemap missing " + page);
});


test("Healthy Kids World visual production guide defines continuity, accessibility and safe release standards", () => {
    const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const guide = fs.readFileSync(path.join(ROOT, "healthy-kids-world-visual-production.html"), "utf8");
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.match(library, /healthy-kids-world-visual-production\.html/);
    assert.match(guide, /property="og:url" content="https:\/\/hsingfitness\.github\.io\/health-management\/healthy-kids-world-visual-production\.html"/);
    for (const phrase of ["Mia, Max", "Captain Tooth", "Ari", "Jo", "Lee", "16:9 landscape", "captions", "transcript", "subject reviewer", "No personal health information"]) {
        assert.ok(guide.toLowerCase().includes(phrase.toLowerCase()), "Visual production guide missing " + phrase);
    }
    assert.match(guide, /@media print/);
    assert.match(guide, /five subjects have silent browser-based animation previews/i);
    assert.match(sitemap, /healthy-kids-world-visual-production\.html/);
    assert.doesNotMatch(guide, /onclick\s*=|fetch\s*\(|XMLHttpRequest|sendBeacon/i);
});

test("Healthy Kids World interactive quiz contains 20 accessible questions and private client-side learning feedback", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const pack = fs.readFileSync(path.join(ROOT, "healthy-kids-world-assessment-pack.html"), "utf8");
    const worksheets = fs.readFileSync(path.join(ROOT, "healthy-kids-world-worksheets.html"), "utf8");
    const teacher = fs.readFileSync(path.join(ROOT, "healthy-kids-world-teacher-resources.html"), "utf8");
    const parent = fs.readFileSync(path.join(ROOT, "healthy-kids-world-parent-guide.html"), "utf8");
    const quiz = fs.readFileSync(path.join(ROOT, "healthy-kids-world-quiz.html"), "utf8");
    const script = fs.readFileSync(path.join(ROOT, "js/hkw-quiz.js"), "utf8");
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    for (const page of [overview, pack, worksheets, teacher, parent]) {
        assert.match(page, /healthy-kids-world-quiz\.html/);
    }
    assert.match(quiz, /property="og:url" content="https:\/\/hsingfitness\.github\.io\/health-management\/healthy-kids-world-quiz\.html"/);
    assert.match(quiz, /id="hkw-quiz-begin"/);
    assert.match(quiz, /id="hkw-quiz-progress"/);
    assert.match(quiz, /aria-live="polite"/);
    assert.match(quiz, /@media print/);
    assert.match(script, /questions\.length!==20/);
    assert.equal((script.match(/\{topic:"/g) || []).length, 20, "Quiz must include 20 questions");
    for (const topic of ["Food Preservation & Safety Control", "Oral Healthcare", "Body Systems", "Fitness", "Nutrition"]) {
        assert.ok(script.includes(topic), "Quiz missing topic " + topic);
    }
    for (const phrase of ["cross-contamination", "kidneys", "trusted adult", "Water is a useful everyday drink", "culture, preferences"]) {
        assert.ok(script.toLowerCase().includes(phrase.toLowerCase()), "Quiz missing learning explanation " + phrase);
    }
    assert.match(script, /Practise missed questions|retry-missed/);
    assert.match(script, /window\.print\(\)/);
    assert.doesNotMatch(quiz + script, /onclick\s*=|fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie|localStorage/i);
    assert.match(sitemap, /healthy-kids-world-quiz\.html/);
});

test("Healthy Kids World provides an accessible first animation preview", () => {
    const preview = fs.readFileSync(path.join(ROOT, "healthy-kids-world-animation-preview.html"), "utf8");
    const player = fs.readFileSync(path.join(ROOT, "js/hkw-animation-preview.js"), "utf8");
    const videoLibrary = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    assert.match(preview, /The Picnic Patrol/);
    assert.match(preview, /aria-live="polite"/);
    assert.match(preview, /prefers-reduced-motion/);
    assert.match(preview, /Read the complete narration transcript/);
    assert.match(preview, /js\/hkw-animation-preview\.js/);
    assert.match(player, /addEventListener\("click"/);
    assert.match(player, /setInterval/);
    assert.match(videoLibrary, /healthy-kids-world-animation-preview\.html/);
    assert.doesNotMatch(player, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
    assert.doesNotMatch(preview, /on(click|load|error)=/i);
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.match(sitemap, /healthy-kids-world-animation-preview\.html/);
});

test("Healthy Kids World offers five topic-specific accessible animation previews", () => {
    const topics = [
        ["oral-health", "healthy-kids-world-animation-oral-health.html", "healthy-kids-world-video-oral-health.html"],
        ["body-systems", "healthy-kids-world-animation-body-systems.html", "healthy-kids-world-video-body-systems.html"],
        ["fitness", "healthy-kids-world-animation-fitness.html", "healthy-kids-world-video-fitness.html"],
        ["nutrition", "healthy-kids-world-animation-nutrition.html", "healthy-kids-world-video-nutrition.html"]
    ];
    const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    const player = fs.readFileSync(path.join(ROOT, "js/hkw-animation-preview.js"), "utf8");
    for (const [topic, file, storyboard] of topics) {
        const html = fs.readFileSync(path.join(ROOT, file), "utf8");
        assert.match(html, new RegExp('data-topic="' + topic + '"'));
        assert.match(html, /aria-live="polite"/);
        assert.match(html, /prefers-reduced-motion/);
        assert.match(html, /Read the complete narration transcript/);
        assert.match(html, new RegExp(file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
        assert.match(html, new RegExp(storyboard));
        assert.match(library, new RegExp(file));
        assert.match(sitemap, new RegExp(file));
    }
    for (const topic of ["oral-health", "body-systems", "fitness", "nutrition", "food-safety"]) {
        assert.match(player, new RegExp('"' + topic + '"'));
    }
    const topicDescriptions = {
        "oral-health": /plaque, gentle brushing, fluoride toothpaste/i,
        "body-systems": /lungs, heart, digestive system and kidneys/i,
        "fitness": /warm-ups, movement choices, body signals, coordination and rest/i,
        "nutrition": /food variety, nutrients, hydration, allergy awareness and respectful eating/i
    };
    const fallbackTitles = {
        "oral-health": "Meet Captain Tooth",
        "body-systems": "Meet the team",
        "fitness": "Choose your adventure",
        "nutrition": "Plan a lunchbox"
    };
    for (const [topic, file] of topics) {
        const html = fs.readFileSync(path.join(ROOT, file), "utf8");
        assert.match(html, topicDescriptions[topic]);
        assert.match(html, new RegExp('<h2 id="scene-title">' + fallbackTitles[topic] + '<\\/h2>'));
        assert.doesNotMatch(html, /food-safety learning story|clean hands, separate foods, temperature and safe storage/i);
    }
    assert.doesNotMatch(player, /fetch\s*\(|XMLHttpRequest|sendBeacon/);
});


test("Healthy Kids World audio production guide covers recording, scene cues and accessibility", () => {
    const guide = fs.readFileSync(path.join(ROOT, "healthy-kids-world-audio-production.html"), "utf8");
    const videos = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const visual = fs.readFileSync(path.join(ROOT, "healthy-kids-world-visual-production.html"), "utf8");
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.match(guide, /48 kHz, 24-bit/);
    assert.match(guide, /−12 to −6 dBFS/);
    assert.match(guide, /Scene recording cue sheets/);
    assert.match(guide, /Adult voice performers first/);
    assert.match(guide, /music.*licence|licence.*music/i);
    assert.match(guide, /captions match the final recorded words/i);
    assert.match(guide, /@media print/);
    assert.match(videos, /healthy-kids-world-audio-production\.html/);
    assert.match(visual, /healthy-kids-world-audio-production\.html/);
    assert.match(sitemap, /healthy-kids-world-audio-production\.html/);
    assert.doesNotMatch(guide, /onclick\s*=|fetch\s*\(|XMLHttpRequest|sendBeacon/i);
});


test("Healthy Kids World character design bible defines original character continuity and production hand-off", () => {
    const bible = fs.readFileSync(path.join(ROOT, "healthy-kids-world-character-bible.html"), "utf8");
    const visual = fs.readFileSync(path.join(ROOT, "healthy-kids-world-visual-production.html"), "utf8");
    const videos = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.match(bible, /property="og:url" content="https:\/\/hsingfitness\.github\.io\/health-management\/healthy-kids-world-character-bible\.html"/);
    for (const phrase of ["Mia", "Max", "Captain Tooth", "Ari", "Jo", "Lee", "Turnaround views", "Expression set", "Asset naming and hand-off", "personal information"]) {
        assert.ok(bible.toLowerCase().includes(phrase.toLowerCase()), "Character bible missing " + phrase);
    }
    assert.match(bible, /front, side, back and three-quarter views/i);
    assert.match(bible, /@media print/);
    assert.match(visual, /healthy-kids-world-character-bible\.html/);
    assert.match(videos, /healthy-kids-world-character-bible\.html/);
    assert.match(sitemap, /healthy-kids-world-character-bible\.html/);
    assert.doesNotMatch(bible, /onclick\s*=|fetch\s*\(|XMLHttpRequest|sendBeacon/i);
});

 
test("Healthy Kids World presents the former detoxification topic accurately as Body Systems", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const topic = fs.readFileSync(path.join(ROOT, "healthy-kids-world-internal-detoxification.html"), "utf8");
    const education = fs.readFileSync(path.join(ROOT, "education.html"), "utf8");
    const navigation = fs.readFileSync(path.join(ROOT, "js/main.js"), "utf8");
    const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");
    assert.ok(overview.includes("<h2>Body Systems</h2>"));
    assert.ok(topic.includes("<title>Body Systems | Healthy Kids World</title>"));
    assert.ok(topic.includes("<h1>Body Systems</h1>"));
    assert.match(topic, /kidneys filter blood/i);
    assert.ok(education.includes(">Body Systems</a>"));
    assert.ok(navigation.includes('["Body Systems", "healthy-kids-world-internal-detoxification.html"]'));
    assert.ok(translations.includes('"education.detox.title": "身体系统"'));
    assert.ok(translations.includes('"education.detox.title": "身体のしくみ"'));
    assert.ok(translations.includes('"education.detox.title": "신체 시스템"'));
    assert.doesNotMatch(overview + topic + education + navigation, /Internal Detoxification/);
});


test("Healthy Kids World production tracker records all five projects and shared release gates", () => {
    const tracker = fs.readFileSync(path.join(ROOT, "healthy-kids-world-production-tracker.html"), "utf8");
    const videos = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const visual = fs.readFileSync(path.join(ROOT, "healthy-kids-world-visual-production.html"), "utf8");
    const audio = fs.readFileSync(path.join(ROOT, "healthy-kids-world-audio-production.html"), "utf8");
    const bible = fs.readFileSync(path.join(ROOT, "healthy-kids-world-character-bible.html"), "utf8");
    const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
    assert.match(tracker, /Five-Animation Production Tracker/);
    for (const title of ["The Picnic Patrol", "Captain Tooth and the Plaque Patrol", "The Body Systems Team", "The Move-and-Play Adventure", "The Rainbow Lunchbox Mission"]) {
        assert.ok(tracker.includes(title), "Production tracker missing " + title);
    }
    for (const gate of ["G1 · Content approved", "G2 · Design approved", "G3 · Animation approved", "G4 · Sound and access approved", "G5 · Release approved"]) {
        assert.ok(tracker.includes(gate), "Production tracker missing " + gate);
    }
    for (const phrase of ["prototype only", "recorded narration", "captions", "transcript", "licence", "children's personal information"]) {
        assert.ok(tracker.toLowerCase().includes(phrase.toLowerCase()), "Production tracker missing " + phrase);
    }
    assert.match(tracker, /@media print/);
    assert.match(videos, /healthy-kids-world-production-tracker\.html/);
    assert.match(visual, /healthy-kids-world-production-tracker\.html/);
    assert.match(audio, /healthy-kids-world-production-tracker\.html/);
    assert.match(bible, /healthy-kids-world-production-tracker\.html/);
    assert.match(sitemap, /healthy-kids-world-production-tracker\.html/);
    assert.doesNotMatch(tracker, /onclick\s*=|fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/i);
    assert.match(tracker, /js\/hkw-production-tracker\.js/);
    const trackerScript = fs.readFileSync(path.join(ROOT, "js/hkw-production-tracker.js"), "utf8");
    assert.match(trackerScript, /localStorage/);
    assert.match(trackerScript, /window\.addEventListener\("storage"/);
    assert.match(trackerScript, /storageUnavailable/);
    assert.doesNotMatch(trackerScript, /fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/);
});


test("Healthy Kids World overview card styles use valid CSS line breaks", () => {
    const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");
    const css = overview.match(/<style>([\s\S]*?)<\/style>/)?.[1] || "";
    assert.match(css, /\.kids-world-card p \{[^}]+\}\s+\.kids-world-card \{ display:block;/);
    assert.match(css, /\.kids-world-card:hover,\.kids-world-card:focus-visible/);
    assert.doesNotMatch(css, /\\n\s*\.kids-world-card/);
});

test("All five animation previews are directly discoverable from the video library", () => {
    const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
    const cards = Array.from(library.matchAll(/<article class="video-card">([\s\S]*?)<\/article>/g), match => match[1]);
    assert.equal(cards.length, 5);
    assert.match(cards[0], /healthy-kids-world-animation-preview\.html/);
    assert.match(library, /healthy-kids-world-animation-(oral-health|body-systems|fitness|nutrition)\.html/);
});


test("Healthy Kids World production checklist is interactive, accessible and browser-local", () => {
    const tracker = fs.readFileSync(path.join(ROOT, "healthy-kids-world-production-tracker.html"), "utf8");
    const script = fs.readFileSync(path.join(ROOT, "js/hkw-production-tracker.js"), "utf8");
    assert.match(tracker, /data-hkw-production-tracker/);
    assert.match(tracker, /data-tracker-progress/);
    assert.match(tracker, /data-tracker-count/);
    assert.match(tracker, /data-tracker-reset/);
    assert.match(tracker, /role="status" aria-live="polite"/);
    assert.match(script, /const STORAGE_KEY = "hkw_production_tracker_v1"/);
    assert.match(script, /function createTaskId/);
    assert.match(script, /window\.addEventListener\("storage"/);
    assert.match(script, /localStorage\.getItem/);
    assert.match(script, /localStorage\.setItem/);
    assert.match(script, /function updateProgress/);
    assert.match(script, /function resetChecklist/);
    assert.doesNotMatch(script, /fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/);
});
