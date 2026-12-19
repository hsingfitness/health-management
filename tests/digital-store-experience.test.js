const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("digital store uses dedicated PDF cover and video thumbnail artwork", () => {
  const store = read("education.html");
  const script = read("js/healthy-kids-store.js");
  for (const file of ["assets/images/hkw-pdf-cover.svg", "assets/images/hkw-video-thumbnail.svg"]) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), "Missing product artwork: " + file);
    assert.match(read(file), /<svg[\s>]/);
  }
  assert.match(script, /hkw-pdf-cover\.svg/);
  assert.match(script, /hkw-video-thumbnail\.svg/);
  assert.match(script, /assets\/images\/products\//);
  assert.match(script, /cover\.onerror/);
  assert.match(script, /cover\.loading\s*=\s*"lazy"/);
  assert.match(store, /aspect-ratio:16\/10/);
});

test("product descriptions and AUD prices are rendered safely and consistently", () => {
  const script = read("js/healthy-kids-store.js");
  assert.match(script, /Intl\.NumberFormat\("en-AU",\s*\{\s*style:\s*"currency",\s*currency:\s*"AUD"\s*\}\)/);
  assert.match(script, /description\.textContent\s*=\s*product\.description/);
  assert.match(script, /Number\.isFinite\(amount\)/);
  assert.doesNotMatch(script, /description\.innerHTML\s*=/);
  assert.match(script, /Secure checkout/);
});

test("checkout requires HTTPS and purchase files are accessed through the authenticated API", () => {
  const store = read("js/healthy-kids-store.js");
  const library = read("js/my-learning.js");
  const backend = read("backend/app/routers/digital.py");
  assert.match(store, /create-checkout-session/);
  assert.match(store, /checkoutUrl\.protocol\s*!==\s*"https:"/);
  assert.match(library, /Authorization: "Bearer " \+ token/);
  assert.match(library, /\/digital\/assets\//);
  assert.match(backend, /Depends\(get_current_user\)/);
  assert.match(backend, /asset\.product_id not in purchased_ids/);
  assert.match(backend, /_create_signed_url\(asset\.storage_path, expires_in\)/);
  assert.match(backend, /SIGNED_URL_SECONDS = \{"pdf": 300, "video": 1800\}/);
});

test("purchase library refreshes PDF links and supports mobile video playback", () => {
  const library = read("js/my-learning.js");
  const html = read("my-learning.html");
  assert.match(library, /Refresh PDF link/);
  assert.match(library, /playsInline = true/);
  assert.match(html, /@media\(max-width:600px\)/);
  assert.match(html, /learning-player\{max-height:55vh\}/);
});

test("mobile Lighthouse includes the digital storefront and purchase library", () => {
  const config = read("lighthouserc.mobile.cjs");
  assert.match(config, /4173\/education\.html/);
  assert.match(config, /4173\/my-learning\.html/);
});
