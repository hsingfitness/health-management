const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/education-access.js"), "utf8");
const styles = fs.readFileSync(path.join(ROOT, "assets/css/education-visual-system.css"), "utf8");
const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");

test("Education reading progress is stored locally by course slug only", () => {
  assert.ok(script.includes('hm_education_progress_v1_" + slug'));
  assert.ok(script.includes("JSON.stringify(Array.from(completed))"));
  assert.ok(script.includes("parseCompletedSections(localStorage.getItem"));
  assert.ok(script.includes("heading.dataset.educationProgressKey"));
  assert.ok(script.includes('["en", "zh", "ja", "ko"]'));
  assert.ok(script.includes("heading.dataset.i18nOriginal"));
  assert.ok(script.includes("legacyTitleOccurrences"));
  assert.ok(script.includes("stableIdentityOccurrences"));
  assert.ok(script.includes('const titleIdentity = translationKey ? "i18n:" + translationKey : "title:" + titleVariants.join("|")'));
  assert.ok(script.includes('const occurrenceKey = parentSignature + ">" + titleIdentity'));
  assert.ok(script.includes('"content:" + fingerprint(stableSignature)'));
  assert.ok(script.includes("completedSections.has(progressKey)"));
  assert.ok(script.includes("completedSections.add(progressKey)"));
  assert.ok(script.includes("catch (error)"));
  assert.doesNotMatch(script, /fetch\([^)]*progress|\/education\/progress/);
});

test("Education index provides accessible per-section completion and progress feedback", () => {
  assert.ok(script.includes('readCheckbox.type = "checkbox"'));
  assert.ok(script.includes('readCheckbox.addEventListener("change"'));
  assert.ok(script.includes('aria-live", "polite"'));
  assert.ok(script.includes("progress.max = entries.length"));
  assert.ok(script.includes("progress.value = completed"));
  assert.ok(script.includes("function translateEducationIndex(index)"));
  assert.ok(script.includes("dictionary[element.dataset.i18n]"));
  assert.ok(script.includes("translateEducationIndex(index);"));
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
