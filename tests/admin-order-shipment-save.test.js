const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const adminJs = fs.readFileSync(path.join(__dirname, "..", "js", "admin.js"), "utf8");

test("delivery status and tracking details are saved in one request", () => {
    assert.match(adminJs, /Save shipment/);
    assert.match(adminJs, /delivery_status: row\.querySelector\("\.admin-delivery-select"\)\.value/);
    assert.match(adminJs, /shipping_carrier: row\.querySelector\("\.admin-shipping-carrier"\)/);
    assert.match(adminJs, /tracking_number: row\.querySelector\("\.admin-tracking-number"\)/);
    assert.match(adminJs, /tracking_url: row\.querySelector\("\.admin-tracking-url"\)/);
    assert.doesNotMatch(adminJs, /admin-delivery-select["']\)\.forEach\(\(select\) => \{\s*select\.addEventListener\("change"/);
});

test("shipment save prevents duplicate clicks and reports result accessibly", () => {
    assert.match(adminJs, /button\.disabled = true;\s*button\.textContent = "Saving…"/);
    assert.match(adminJs, /class="admin-shipment-save-status" role="status" aria-live="polite"/);
    assert.match(adminJs, /status\.textContent = "Shipment details saved\."/);
    assert.match(adminJs, /status\.textContent = "Save failed: "/);
    assert.match(adminJs, /finally \{\s*button\.disabled = false;/);
});
