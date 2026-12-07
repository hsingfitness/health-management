const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/account-dashboard.js"), "utf8");

test("Education review notice is reset when a later refresh no longer requires review", () => {
  assert.ok(script.includes('review.hidden = !access.requires_review'));
  assert.ok(script.includes('review.textContent = access.requires_review ? t("account.dashboard.educationReview") : ""'));
});
