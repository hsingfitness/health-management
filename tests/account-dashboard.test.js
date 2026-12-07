const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const page = read("account.html");
const dashboard = read("js/account-dashboard.js");
const auth = read("js/auth.js");
const i18n = read("js/i18n.js");
const translations = read("js/i18n/translations.js");
const payments = read("backend/app/routers/payments.py");

test("account dashboard is a private, no-index page with the expected sections", () => {
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(page, /id="account-profile-title"/);
  assert.match(page, /id="account-education-title"/);
  assert.match(page, /id="orders"/);
  assert.match(page, /id="account-order-list"/);
  assert.match(page, /js\/account-dashboard\.js/);
});

test("account dashboard reads only the signed-in user's existing account endpoints", () => {
  assert.match(dashboard, /getAccountData\("\/auth\/me", token\)/);
  assert.match(dashboard, /getAccountData\("\/education\/access", token\)/);
  assert.match(dashboard, /getAccountData\("\/payments\/orders", token\)/);
  assert.match(dashboard, /cache: "no-store"/);
  assert.match(dashboard, /credentials: "omit"/);
  assert.match(dashboard, /Authorization: "Bearer " \+ token/);
  assert.match(payments, /Order\.user_id == str\(current_user\.id\)/);
});

test("dashboard renders API-provided values as text and never injects HTML", () => {
  assert.match(dashboard, /\.textContent\s*=/);
  assert.match(dashboard, /\.replaceChildren\(\)/);
  assert.doesNotMatch(dashboard, /innerHTML|insertAdjacentHTML|document\.write/);
});

test("dashboard does not persist account, order, or Education response data", () => {
  assert.doesNotMatch(dashboard, /localStorage\.(setItem|removeItem)/);
  assert.doesNotMatch(dashboard, /sessionStorage/);
  assert.doesNotMatch(dashboard, /analytics|health.answers|assessment.answers/i);
});

test("account menu links to the dashboard and orders section", () => {
  assert.match(auth, /addMenuLink\("My Account", "account\.html"\)/);
  assert.match(auth, /addMenuLink\("My Orders", "account\.html#orders"\)/);
  assert.match(i18n, /"nav\.myAccount": "My Account"/);
  assert.match(i18n, /links\[2\].*nav\.myOrders/s);
});

test("dashboard re-renders dynamic labels when the selected language changes", () => {
  assert.match(dashboard, /document\.addEventListener\("hm:languagechange", renderCurrentLanguage\)/);
  assert.match(dashboard, /function renderCurrentLanguage\(\)/);
});

test("payment and delivery status values are localized instead of exposing raw API codes", () => {
  assert.match(dashboard, /function localizedStatus\(value\)/);
  assert.match(dashboard, /paid: "account\.dashboard\.statusPaid"/);
  assert.match(dashboard, /shipped: "account\.dashboard\.statusShipped"/);
});

test("dashboard interface labels are translated for all supported non-English languages", () => {
  for (const key of [
    "nav.myAccount",
    "account.dashboard.title",
    "account.dashboard.profile",
    "account.dashboard.education",
    "account.dashboard.orders",
    "account.dashboard.ordersEmpty",
    "account.dashboard.sessionExpired",
    "account.dashboard.statusPaid",
    "account.dashboard.statusPending",
    "account.dashboard.statusCanceled",
    "account.dashboard.statusFailed",
    "account.dashboard.statusShipped",
    "account.dashboard.statusDelivered"
  ]) {
    assert.equal((translations.match(new RegExp('"' + key.replaceAll(".", "\\.") + '"', "g")) || []).length, 3, key);
  }
});
