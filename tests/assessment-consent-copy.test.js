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
        assert.match(html, /Please read the <a[^>]*>Privacy Policy<\/a> before submitting/i);
    });
}
