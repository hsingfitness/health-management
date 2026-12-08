const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/marketplace.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "marketplace.html"), "utf8");
const css = fs.readFileSync(path.join(ROOT, "assets/css/visual-quality-pass.css"), "utf8");
const translations = fs.readFileSync(path.join(ROOT, "js/i18n/translations.js"), "utf8");

test("Marketplace saved products remain browser-local and validate stored IDs", () => {
  assert.ok(script.includes('const SAVED_PRODUCTS_KEY = "hm_marketplace_saved_v1"'));
  assert.ok(script.includes("window.localStorage.getItem(SAVED_PRODUCTS_KEY)"));
  assert.ok(script.includes("window.localStorage.setItem(SAVED_PRODUCTS_KEY"));
  assert.ok(script.includes('typeof id === "string"'));
  assert.doesNotMatch(script, /fetch\([^)]*saved|\/saved-products/);
});

test("Marketplace supports accessible save and saved-only filtering", () => {
  assert.ok(script.includes("data-save-product"));
  assert.ok(script.includes('aria-pressed="' + "$" + '{isSaved}"'));
  assert.ok(script.includes("data-saved-filter"));
  assert.ok(script.includes("savedProductIds.has(card.dataset.productId)"));
  assert.ok(script.includes("marketplace-saved-empty"));
  assert.ok(script.includes("const catalogueMessage = grid && grid.querySelector(\".marketplace-empty-state\")"));
  assert.ok(script.includes("savedProductIds.size > 0"));
  assert.ok(script.includes("SAVED_PRODUCT_TEXT.noMatches"));
  assert.ok(html.includes('data-saved-filter aria-pressed="false"'));
  assert.match(css, /product-card__save/);
  assert.match(css, /saved-products-toggle/);
});

test("Marketplace saved filter has Chinese, Japanese and Korean labels", () => {
  for (const value of ["仅显示收藏", "お気に入りのみ表示", "저장한 상품만 보기"]) {
    assert.ok(translations.includes(value));
  }
});
test("Marketplace reports when browser storage cannot persist saved products", () => {
  assert.ok(script.includes("SAVED_PRODUCT_TEXT.storageUnavailable"));
  assert.ok(script.includes('status.hidden = persisted'));
  assert.ok(html.includes('data-saved-status role="status" aria-live="polite" hidden'));
});

test("Marketplace synchronizes saved products across browser tabs", () => {
  assert.ok(script.includes('window.addEventListener("storage", handleSavedProductsStorage)'));
  assert.ok(script.includes("function handleSavedProductsStorage(event)"));
  assert.ok(script.includes("parseSavedProductIds(event.key === null ? \"[]\" : event.newValue)"));
  assert.ok(script.includes("updateSavedProductButtons()"));
});
test("Marketplace supports product search combined with category and saved filters", () => {
  assert.ok(html.includes('data-product-search'));
  assert.ok(script.includes('searchInput.addEventListener("input", applyCategoryFilter)'));
  assert.ok(script.includes("matchesSearch"));
  assert.ok(script.includes('data-search-text="${escapeAttribute(searchableText)}"'));
  assert.ok(script.includes('(card.dataset.searchText || "").toLowerCase().includes(searchTerm)'));
  assert.ok(script.includes("SEARCH_TEXT.noMatches"));
  assert.ok(script.includes("const match = matchesCategory && matchesSaved && matchesSearch"));
  for (const value of ["搜索商品", "商品を検索", "상품 검색"]) assert.ok(translations.includes(value));
  assert.match(css, /\.marketplace-search/);
});
test("Marketplace search excludes repeated button labels and matches product details only", () => {
  assert.ok(script.includes('const searchableText = [p.name, p.description].filter(Boolean).join(" ")'));
  assert.ok(script.includes('data-search-text="${escapeAttribute(searchableText)}"'));
  assert.ok(script.includes('card.dataset.searchText || ""'));
  assert.doesNotMatch(script, /card\.textContent\.toLocaleLowerCase\(\)\.includes\(searchTerm\)/);
});
test("Marketplace search metadata escapes attribute quotes", () => {
  assert.ok(script.includes('function escapeAttribute(str)'));
  assert.ok(script.includes('replace(/"/g, "&quot;")'));
  assert.ok(script.includes('replace(/\'/g, "&#39;")'));
});
test("Marketplace search uses locale-independent case folding", () => {
  assert.ok(script.includes('searchInput.value.trim().toLowerCase()'));
  assert.ok(script.includes('(card.dataset.searchText || "").toLowerCase().includes(searchTerm)'));
  assert.doesNotMatch(script, /searchTerm.*toLocaleLowerCase|searchText.*toLocaleLowerCase/);
});


test("Marketplace saved filter shows the number of saved products available in the catalogue", () => {
  assert.ok(script.includes('document.querySelector("[data-saved-count]")'));
  assert.ok(script.includes("availableSavedCount"));
  assert.ok(html.includes('data-saved-count'));
  assert.match(css, /\.saved-products-count/);
});

test("Marketplace translation preserves the saved-product count element", () => {
  assert.ok(html.includes('<span data-i18n="marketplace.savedOnly">Saved items</span>'));
  assert.ok(html.includes('<span class="saved-products-count" data-saved-count></span>'));
  assert.doesNotMatch(html, /<button[^>]*data-saved-filter[^>]*data-i18n=/);
});

test("Marketplace clears saved count while catalogue reloads or is unavailable", () => {
  assert.ok(script.includes('const savedCount = document.querySelector("[data-saved-count]")'));
  assert.ok(script.includes('if (savedCount) savedCount.textContent = ""'));
  assert.ok(script.includes('grid.innerHTML = ""'));
});
