const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const marketplace = fs.readFileSync(path.join(__dirname, "..", "js", "marketplace.js"), "utf8");

test("locked-content modal has an accessible name and description", () => {
    assert.match(marketplace, /role="dialog" aria-modal="true" aria-labelledby="hm-content-modal-title" aria-describedby="hm-content-modal-body"/);
});

test("locked-content modal supports Escape, keyboard focus containment and focus restoration", () => {
    assert.match(marketplace, /event\.key === "Escape"/);
    assert.match(marketplace, /event\.key !== "Tab"/);
    assert.match(marketplace, /event\.shiftKey && document\.activeElement === first/);
    assert.match(marketplace, /document\.activeElement === last/);
    assert.match(marketplace, /returnTarget\.focus\(\)/);
    assert.match(marketplace, /closeButton\.focus\(\)/);
    assert.match(marketplace, /const returnFocusTarget = document\.activeElement/);
});

test("content dialog status text and close control are translated", () => {
    for (const phrase of [
        "Purchase this product to unlock its content",
        "购买此商品后即可解锁内容",
        "コンテンツを解除するには商品を購入してください",
        "콘텐츠를 잠금 해제하려면 상품을 구매하세요"
    ]) {
        assert.ok(marketplace.includes(phrase), "missing translation: " + phrase);
    }
    assert.match(marketplace, /setAttribute\("aria-label", modalText\("close"\)/);
});
