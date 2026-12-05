const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const pages = ["assessment.html", "assessment_member.html", "assessment_vip.html"];

for (const page of pages) {
    test(page + " explains encrypted operator download and links the privacy policy", () => {
        const html = fs.readFileSync(path.join(__dirname, "..", page), "utf8");
        assert.match(html, /downloaded as an encrypted file to the operator's computer/i);
        assert.match(html, /href="legal\/privacy-policy\.html"/);
        assert.match(html, /data-i18n="assessment\.privacyNotePrefix"/);
        assert.match(html, /data-i18n="assessment\.privacyPolicyLink"/);
        assert.match(html, /data-i18n="assessment\.privacyNoteSuffix"/);
        assert.match(html, /data-i18n="assessment\.consentStatement"/);
    });
}


test("health submission consent and privacy note are translated in all supported languages", () => {
    const dictionary = fs.readFileSync(path.join(__dirname, "..", "js", "i18n", "translations.js"), "utf8");
    for (const key of ["assessment.privacyNotePrefix", "assessment.privacyPolicyLink", "assessment.privacyNoteSuffix", "assessment.consentStatement"]) {
        assert.equal(dictionary.split("\"" + key + "\"").length - 1, 3, key + " should exist in Chinese, Japanese and Korean");
    }
});
