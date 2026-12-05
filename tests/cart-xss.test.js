const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadCart(savedItems) {
    const storage = {
        getItem(key) {
            return key === "hm_cart_v1" ? JSON.stringify(savedItems) : null;
        },
        setItem() {}
    };
    const window = { localStorage: storage };
    const document = {
        readyState: "loading",
        addEventListener() {}
    };
    const context = { window, document, Intl, Number, Array, JSON };
    const source = fs.readFileSync(path.join(__dirname, "..", "js", "cart.js"), "utf8");
    vm.runInNewContext(source, context, { filename: "js/cart.js" });
    return { cart: window.HMCart, source };
}

test("cart storage rejects malformed items and normalizes unsafe display fields", () => {
    const malicious = '<img src=x onerror="globalThis.pwned=true">';
    const { cart, source } = loadCart([
        {
            id: "product-1",
            name: malicious,
            price: "12.50",
            icon: malicious,
            qty: 2
        },
        {
            id: "product-2",
            name: "Bad quantity",
            price: 4,
            icon: "🛒",
            qty: malicious
        },
        {
            id: "product-3",
            name: "Too many",
            price: 4,
            icon: "🛒",
            qty: 100
        },
        null
    ]);

    const items = cart.getItems();
    assert.equal(items.length, 1);
    assert.equal(items[0].name, malicious);
    assert.equal(items[0].icon, "🛒");
    assert.equal(items[0].price, 12.5);
    assert.equal(items[0].qty, 2);

    // Product-controlled values are assigned to text nodes, never concatenated into HTML.
    assert.match(source, /icon\.textContent = item\.icon/);
    assert.match(source, /name\.textContent = item\.name/);
    assert.match(source, /quantityValue\.textContent = String\(item\.qty\)/);
    assert.doesNotMatch(source, /'<div class="cart-item__icon"[^\n]*item\.icon/);
});
