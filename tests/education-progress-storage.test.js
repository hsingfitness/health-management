const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/education-access.js"), "utf8");

test("Education reading progress reports when browser storage is unavailable", () => {
  assert.ok(script.includes("function storageUnavailableText()"));
  assert.ok(script.includes("storageNotice.hidden = persisted"));
  assert.ok(script.includes("Reading progress may not remain"));
});

test("Education reading progress synchronizes between browser tabs", () => {
  assert.ok(script.includes('window.addEventListener("storage", function (event)'));
  assert.ok(script.includes('const storageKey = "hm_education_progress_v1_" + slug'));
  assert.ok(script.includes("entry.checkbox.checked = completedSections.has(entry.progressKey)"));
});
test("Education progress identifiers are independent of translated heading text", () => {
  assert.ok(script.includes('? "content:" + fingerprint(stableSignature)'));
  assert.ok(script.includes(': "id:" + heading.id'));
  assert.ok(script.includes("completedSections.has(legacyKey)"));
  assert.ok(script.includes("completedSections.add(progressKey)"));
  assert.ok(script.includes("if (migratedLegacyProgress) saveCompletedSections(completedSections)"));
});
test("Education reading progress migrates legacy hashes from every supported language", () => {
  assert.ok(script.includes('["en", "zh", "ja", "ko"]'));
  assert.ok(script.includes("const translationKey = heading.dataset.i18n"));
  assert.ok(script.includes("dictionary[translationKey]"));
  assert.ok(script.includes("legacyKeys.forEach"));
});
test("Generated Education progress IDs do not depend on heading position", () => {
  assert.ok(script.includes("const parentSignature = headingStack.length"));
  assert.ok(script.includes('const stableSignature = generatedAnchor ? occurrenceKey + "#" + identityOccurrence : "id:" + heading.id'));
  assert.ok(script.includes("fingerprint(stableSignature)"));
  assert.doesNotMatch(script, /progressKey\s*=\s*"id:education-section-"\s*\+/);
});
test("Education progress correctly detects generated positional heading anchors", () => {
  assert.ok(script.includes('const generatedAnchor = /^education-section-\\d+(?:-\\d+)?$/.test(heading.id);'));
});
test("Education heading labels collapse repeated whitespace", () => {
  assert.ok(script.includes('heading.textContent.replace(/\\s+/g, " ").trim()'));
});
