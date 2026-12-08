const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");

test.skip("Legacy social launch kit is not part of the digital store", () => {
  const page = fs.readFileSync(path.join(ROOT, "healthy-kids-world-social-launch-kit.html"), "utf8");
  const topics = [
    "The Picnic Patrol",
    "Captain Tooth and the Plaque Patrol",
    "The Body Systems Team",
    "The Move-and-Play Adventure",
    "The Rainbow Lunchbox Mission"
  ];
  topics.forEach((topic) => assert.ok(page.includes(topic), "Missing social publishing pack: " + topic));
  assert.match(page, /parents, carers and educators/);
  assert.match(page, /adult-managed distribution/i);
  assert.match(page, /Do not ask children to comment, send direct messages, share personal details/);
  assert.match(page, /final animation, narration, sound mix, captions, health review and rights checks/);
  assert.match(page, /healthy-kids-world-production-tracker\.html/);
  assert.match(page, /healthy-kids-world-captions\.html/);
  assert.doesNotMatch(page, /\son[a-z]+\s*=/i);
});

test.skip("Legacy social launch kit print controls are not part of the digital store", () => {
  const page = fs.readFileSync(path.join(ROOT, "healthy-kids-world-social-launch-kit.html"), "utf8");
  const script = fs.readFileSync(path.join(ROOT, "js", "hkw-social-launch-kit.js"), "utf8");
  assert.match(page, /data-print-launch/);
  assert.match(page, /js\/hkw-social-launch-kit\.js/);
  assert.match(script, /addEventListener\(["']click["']/);
  assert.match(script, /window\.print\(\)/);
  assert.doesNotMatch(page, /onclick=/i);
});
