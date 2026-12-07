const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const adminHtml = fs.readFileSync(path.join(root, "admin.html"), "utf8");
const adminJs = fs.readFileSync(path.join(root, "js", "admin.js"), "utf8");
const adminCss = fs.readFileSync(path.join(root, "assets", "css", "admin-operations.css"), "utf8");
const translations = fs.readFileSync(path.join(root, "js", "i18n", "translations.js"), "utf8");

test("operations overview is available only to super admins", () => {
    assert.match(adminHtml, /id="operations-tab-btn"[^>]*hidden/);
    assert.match(adminJs, /if \(isSuperAdmin\) document\.getElementById\("operations-tab-btn"\)\.hidden = false/);
    assert.match(adminJs, /if \(isSuperAdmin\) \{/);
    assert.match(adminJs, /await Promise\.all\(\[initSecurityStatus\(\), initOperationsOverview\(\)\]\)/);
    assert.match(adminJs, /operationsRefreshButton\.addEventListener\("click", initOperationsOverview\)/);
    assert.match(adminHtml, /id="ops-services-refresh-btn"[^>]*aria-controls="ops-services-updated"/);
    assert.match(adminJs, /if \(operationsRefreshInProgress\) return;/);
    assert.match(adminJs, /new Date\(\)\.toLocaleTimeString\(\)/);
});

test("operations freshness message survives language changes and re-renders translated status", () => {
    assert.match(adminJs, /let operationsLastCheck = null;/);
    assert.match(adminJs, /function renderOperationsFreshness\(\)/);
    assert.match(adminJs, /operationsLastCheck\.messageKey/);
    assert.match(adminJs, /operationsLastCheck\.checkedAt/);
    assert.match(adminJs, /renderOperationsStatusLabels\(\);\s*renderOperationsFreshness\(\);/);
    assert.match(adminJs, /messageKey: complete \? "admin\.operations\.servicesUpdated" : "admin\.operations\.servicesPartial"/);
    assert.match(adminJs, /messageKey: "admin\.operations\.servicesError"/);
});

test("operations overview uses existing read-only health and order endpoints", () => {
    assert.match(adminJs, /authedRequest\("\/health"\)/);
    assert.match(adminJs, /authedRequest\("\/status"\)/);
    assert.match(adminJs, /authedRequest\("\/admin\/orders"\)/);
    assert.match(adminJs, /renderOperationsOrderSummary\(orders\)/);
    assert.doesNotMatch(adminJs, /authedRequest\("\/contact/);
});

test("operations order summary renders aggregate counts without customer details", () => {
    const start = adminJs.indexOf("function renderOperationsOrderSummary(orders)");
    const end = adminJs.indexOf("/* ---------- gate + init ---------- */", start);
    assert.notEqual(start, -1);
    const summary = adminJs.slice(start, end);
    assert.match(summary, /orders\.length/);
    assert.match(summary, /order\.status === "paid"/);
    assert.match(summary, /order\.delivery_status/);
    assert.doesNotMatch(summary, /customer_name|customer_email|shipping_details|tracking_number|order\.items/);
});

test("service panel distinguishes configuration from live provider testing", () => {
    assert.match(adminHtml, /Configuration indicators are not live provider transaction tests/);
    assert.match(adminJs, /health\.database === "connected"/);
    assert.match(adminJs, /config\.stripe_configured === true/);
    assert.match(adminJs, /config\.stripe_webhook_configured === true/);
    assert.match(adminJs, /config\.gmail_configured === true/);
    assert.match(adminJs, /config\.rate_limit_configured === true/);
    assert.match(adminJs, /config\.app_environment/);
    assert.match(adminJs, /admin\.operations\.productionMode/);
    assert.match(adminHtml, /id="ops-app-environment"/);
});

test("contact enquiries are clearly documented as email-only and not retained in the app", () => {
    assert.match(adminHtml, /id="operations-enquiries-title"/);
    assert.match(adminHtml, /does not store enquiry content or provide an in-app enquiry history/);
    assert.match(adminHtml, /do not add enquiry content to health-assessment records/);
});

test("operations overview has responsive layout and translated labels", () => {
    assert.match(adminCss, /@media \(max-width: 760px\)/);
    assert.match(adminCss, /@media \(max-width: 420px\)/);
    for (const key of ["admin.tab.operations", "admin.operations.ordersTitle", "admin.operations.servicesTitle", "admin.operations.enquiriesTitle", "admin.operations.appEnvironment", "admin.operations.productionMode", "admin.operations.nonProductionMode", "admin.operations.refresh", "admin.operations.lastChecked"]) {
        assert.equal((translations.match(new RegExp('"' + key + '"', "g")) || []).length, 3, key);
    }
});
