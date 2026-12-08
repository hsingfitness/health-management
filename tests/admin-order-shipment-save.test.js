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


test("customer shipment email is a manual email-app draft, never an automatic send", () => {
    assert.match(adminJs, /admin-customer-update-btn/);
    assert.match(adminJs, /window\.location\.href = mailto/);
    assert.match(adminJs, /Your email app should open with a draft\. Review it before sending\./);
    assert.match(adminJs, /encodeURIComponent\(email\)/);
    assert.match(adminJs, /parsed\.protocol === "https:"/);
    assert.match(adminJs, /!parsed\.username && !parsed\.password/);
    assert.doesNotMatch(adminJs, /fetch\([^)]*customer.*email/i);
});

test("customer email draft is unavailable without a customer email or shipment status", () => {
    assert.match(adminJs, /\["shipped", "delivered"\]\.includes\(o\.delivery_status\)/);
    assert.match(adminJs, /typeof o\.customer_email === "string"/);
    assert.match(adminJs, /emailButton\.disabled = !canPrepare/);
});


test("customer email draft uses only the saved delivery status, not an unsaved dropdown selection", () => {
    assert.match(adminJs, /data-delivery-status="\$\{escapeHtml\(o\.delivery_status \|\| "pending"\)\}"/);
    assert.match(adminJs, /const deliveryStatus = button\.dataset\.deliveryStatus \|\| "pending"/);
    assert.match(adminJs, /emailButton\.dataset\.deliveryStatus = savedOrder\.delivery_status \|\| "pending"/);
    assert.doesNotMatch(adminJs, /const deliveryStatus = row\.querySelector\("\.admin-delivery-select"\)\.value/);
});
