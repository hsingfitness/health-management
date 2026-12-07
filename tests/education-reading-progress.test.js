const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/education-access.js"), "utf8");
const styles = fs.readFileSync(path.join(ROOT, "assets/css/education-visual-system.css"), "utf8");
const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");

test("Education reading progress is stored locally by course slug only", () => {
  assert.match(script, /hm_education_progress_v1_\" \+ slug/);
  assert.match(script, /JSON\.stringify\(Array\.from\(completed\)\)/);
  assert.match(script, /JSON\.parse\(localStorage\.getItem/);
  assert.match(script, /catch \(error\)/);
  assert.doesNotMatch(script, /fetch\([^)]*progress|\/education\/progress/);
});

test("Education index provides accessible per-section completion and progress feedback", () => {
  assert.match(script, /readCheckbox\.type = \"checkbox\"/);
  assert.match(script, /readCheckbox\.addEventListener\(\"change\"/);
  assert.match(script, /aria-live\", \"polite\"/);
  assert.match(script, /progress\.max = entries\.length/);
  assert.match(script, /progress\.value = completed/);
  assert.match(script, /function translateEducationIndex\\(index\\)/);
  assert.match(script, /dictionary\\[element\\.dataset\\.i18n\\]/);
  assert.match(script, /translateEducationIndex\\(index\\)/);
  assert.match(styles, /education-read-control/);
  assert.match(styles, /education-progress-summary/);
});

test("Education reading progress labels exist in Chinese, Japanese and Korean", () => {
  for (const key of [
    "education.progress.summary",
    "education.progress.markRead",
    "education.progress.progressLabel"
  ]) {
    assert.equal(translations.split(JSON.stringify(key) + ":").length - 1, 3, key);
  }
});
