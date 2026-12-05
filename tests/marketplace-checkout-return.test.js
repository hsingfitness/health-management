const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const cart = fs.readFileSync(path.join(__dirname, "..", "js", "cart.js"), "utf8");
const marketplace = fs.readFileSync(path.join(__dirname, "..", "js", "marketplace.js"), "utf8");

test("marketplace checkout keeps guest order credentials in tab-scoped storage", () => {
    assert.match(cart, /order_access_token/);
    assert.match(cart, /sessionStorage\.setItem\("hm_pending_marketplace_order"/);
    assert.match(cart, /orderId: String\(data\.order_id\)/);
    assert.doesNotMatch(cart, /[?&]token=|success_path:[^\n]*access_token/);
});

test("marketplace return verifies payment through the backend using a request header", () => {
    assert.match(marketplace, /\/payments\/orders\/" \+ encodeURIComponent\(orderId\) \+ "\/verify/);
    assert.match(marketplace, /headers\["X-Order-Access-Token"\] = pendingOrder\.accessToken/);
    assert.match(marketplace, /data\.status === "paid"/);
});

test("cart quantities are reduced only after payment is confirmed", () => {
    const paidBranch = marketplace.indexOf('if (data && data.status === "paid")');
    const removeItems = marketplace.indexOf("removePurchasedQuantities(pendingOrder.items)", paidBranch);
    const pendingBranch = marketplace.indexOf('showCheckoutResult(checkoutText("pending")');
    assert.ok(paidBranch >= 0);
    assert.ok(removeItems > paidBranch);
    assert.ok(pendingBranch > paidBranch);
    assert.match(marketplace, /window\.HMCart\.setQty\(productId, current\.qty - quantity\)/);
});

test("canceled checkout preserves the cart and removes the pending order credential", () => {
    assert.match(marketplace, /checkoutState === "canceled"[\s\S]*?clearPendingOrder\(\)[\s\S]*?checkoutText\("canceled"\)/);
    assert.match(marketplace, /Checkout was canceled\. Your cart has been kept unchanged\./);
});
