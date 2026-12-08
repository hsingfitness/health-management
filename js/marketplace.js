/* =========================================================
   Health Management — Marketplace
   Loads only approved active products from the backend. Static
   sample products are never shown as a fallback, and an empty or
   unavailable catalogue is clearly reported to visitors.
========================================================= */

(function () {
    "use strict";

    const LANG_KEY = "hm_lang";

    const BADGE_CLASS = {
        "Best Seller": "badge--gold",
        "Popular": "badge--purple",
        "New": "badge--blue",
        "Top Rated": "badge--green",
        "Chef's Pick": "badge--green"
    };

    // Small fixed vocabulary of badge labels reused across products —
    // translated here rather than per-product, since they're not
    // product-specific content.
    const BADGE_TEXT = {
        "Best Seller": { zh: "畅销", ja: "ベストセラー", ko: "베스트셀러" },
        "Optional": { zh: "可选", ja: "任意", ko: "선택" },
        "Popular": { zh: "热门", ja: "人気", ko: "인기" },
        "New": { zh: "新品", ja: "新商品", ko: "신상품" },
        "Top Rated": { zh: "好评优选", ja: "高評価", ko: "평점 우수" },
        "Chef's Pick": { zh: "主厨推荐", ja: "シェフのおすすめ", ko: "셰프 추천" }
    };

    const ADD_TO_CART_TEXT = { zh: "加入购物车", ja: "カートに追加", ko: "장바구니에 담기" };
    const ITEM_UNIT = { zh: "件", ja: "件", ko: "개" };
    const AUD_FORMATTER = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
    const SAVED_PRODUCTS_KEY = "hm_marketplace_saved_v1";
    const SAVED_PRODUCT_TEXT = {
        save: { en: "Save", zh: "收藏", ja: "保存", ko: "저장" },
        remove: { en: "Remove", zh: "取消收藏", ja: "保存解除", ko: "저장 취소" },
        empty: {
            en: "You have not saved any products yet.",
            zh: "你还没有收藏任何商品。",
            ja: "まだ商品を保存していません。",
            ko: "아직 저장한 상품이 없습니다."
        },
        noMatches: {
            en: "No saved products match the current filters.",
            zh: "当前筛选条件下没有符合条件的收藏商品。",
            ja: "現在の検索・絞り込み条件に一致する保存済み商品はありません。",
            ko: "현재 검색 및 필터 조건과 일치하는 저장된 상품이 없습니다."
        },
        storageUnavailable: {
            en: "Browser storage is unavailable. This change will not remain after you leave or refresh this page.",
            zh: "浏览器存储不可用。离开或刷新页面后，这项更改可能无法保留。",
            ja: "ブラウザーのストレージを利用できません。この変更はページを離れるか再読み込みすると保持されません。",
            ko: "브라우저 저장소를 사용할 수 없습니다. 페이지를 떠나거나 새로고침하면 변경 사항이 유지되지 않습니다."
        }
    };

    function parseSavedProductIds(rawValue) {
        try {
            const stored = JSON.parse(rawValue || "[]");
            return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === "string" && id.length > 0 && id.length <= 128) : []);
        } catch (err) {
            return new Set();
        }
    }

    function readSavedProductIds() {
        try {
            return parseSavedProductIds(window.localStorage.getItem(SAVED_PRODUCTS_KEY));
        } catch (err) {
            return new Set();
        }
    }

    const savedProductIds = readSavedProductIds();

    function persistSavedProductIds() {
        try {
            window.localStorage.setItem(SAVED_PRODUCTS_KEY, JSON.stringify(Array.from(savedProductIds)));
            return true;
        } catch (err) {
            return false;
        }
    }

    function savedProductLabel(isSaved) {
        const lang = currentLang();
        const labels = SAVED_PRODUCT_TEXT[isSaved ? "remove" : "save"];
        return labels[lang] || labels.en;
    }

    function updateSavedProductButtons() {
        document.querySelectorAll("[data-save-product]").forEach((button) => {
            const isSaved = savedProductIds.has(button.dataset.id);
            const label = savedProductLabel(isSaved);
            const icon = button.querySelector("[data-save-icon]");
            const text = button.querySelector("[data-save-label]");
            if (icon) icon.textContent = isSaved ? "♥" : "♡";
            if (text) text.textContent = label;
            button.setAttribute("aria-pressed", String(isSaved));
            button.setAttribute("aria-label", label + ": " + (button.dataset.name || ""));
        });
    }

    function handleSavedProductsStorage(event) {
        if (event.key !== SAVED_PRODUCTS_KEY && event.key !== null) return;
        savedProductIds.clear();
        parseSavedProductIds(event.key === null ? "[]" : event.newValue).forEach((id) => savedProductIds.add(id));
        updateSavedProductButtons();
        applyCategoryFilter();
    }
    const CATALOGUE_MESSAGES = {
        empty: {
            en: "No approved products are available yet. Please check back soon.",
            zh: "目前没有已审核上架的商品，请稍后再来查看。",
            ja: "現在、審査済みの商品はありません。後ほどご確認ください。",
            ko: "현재 승인된 상품이 없습니다. 나중에 다시 확인해 주세요."
        },
        unavailable: {
            en: "The marketplace is temporarily unavailable. Please try again later.",
            zh: "商城暂时无法连接，请稍后再试。",
            ja: "マーケットプレイスに一時的に接続できません。後でもう一度お試しください。",
            ko: "마켓플레이스에 일시적으로 연결할 수 없습니다. 나중에 다시 시도해 주세요."
        }
    };

    function currentLang() {
        try {
            return window.localStorage.getItem(LANG_KEY) || "en";
        } catch (err) {
            return "en";
        }
    }

    function badgeText(text) {
        const lang = currentLang();
        const entry = BADGE_TEXT[text];
        return entry && entry[lang] ? entry[lang] : text;
    }

    function addToCartText() {
        const lang = currentLang();
        return ADD_TO_CART_TEXT[lang] || "Add to Cart";
    }

    function badgeClass(text) {
        return BADGE_CLASS[text] || "badge--muted";
    }

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str == null ? "" : String(str);
        return div.innerHTML;
    }

    function escapeAttribute(str) {
        return escapeHtml(str).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    const VIEW_CONTENT_TEXT = { zh: "查看内容", ja: "コンテンツを見る", ko: "콘텐츠 보기" };
    const LOCKED_TEXT = { zh: "购买后解锁", ja: "購入後に解除", ko: "구매 후 잠금 해제" };

    const MODAL_MESSAGES = {
        close: { zh: "关闭", ja: "閉じる", ko: "닫기" },
        locked: {
            en: "Purchase this product to unlock its content. Add it to your cart and complete checkout, then return here.",
            zh: "购买此商品后即可解锁内容。请先加入购物车并完成结账，然后返回此处。",
            ja: "コンテンツを解除するには商品を購入してください。カートに追加して決済を完了し、ここに戻ってください。",
            ko: "콘텐츠를 잠금 해제하려면 상품을 구매하세요. 장바구니에 추가하고 결제를 완료한 다음 여기로 돌아오세요."
        },
        loadError: {
            en: "Something went wrong loading this content. Please try again later.",
            zh: "加载内容时出现问题，请稍后重试。",
            ja: "コンテンツの読み込み中に問題が発生しました。後でもう一度お試しください。",
            ko: "콘텐츠를 불러오는 중 문제가 발생했습니다. 나중에 다시 시도해 주세요."
        },
        networkError: {
            en: "Can't reach the server right now. Please try again later.",
            zh: "目前无法连接服务器，请稍后重试。",
            ja: "現在サーバーに接続できません。後でもう一度お試しください。",
            ko: "현재 서버에 연결할 수 없습니다. 나중에 다시 시도해 주세요."
        }
    };

    function modalText(key) {
        const lang = currentLang();
        return (MODAL_MESSAGES[key] && MODAL_MESSAGES[key][lang]) || MODAL_MESSAGES[key].en;
    }

    function viewContentText() {
        return VIEW_CONTENT_TEXT[currentLang()] || "View Content";
    }

    function lockedText() {
        return LOCKED_TEXT[currentLang()] || "Unlocks after purchase";
    }

    function renderCard(p) {
        const badges = (p.badges || [])
            .map((b) => `<span class="badge ${badgeClass(b)}">${escapeHtml(badgeText(b))}</span>`)
            .join("");

        const isDigital = p.content_type === "digital_text";
        const productId = String(p.id);
        const isSaved = savedProductIds.has(productId);
        const searchableText = [p.name, p.description].filter(Boolean).join(" ");
        const savedLabel = savedProductLabel(isSaved);
        const lockedRow = isDigital
            ? `<div class="product-card__locked">
                    <span class="product-card__locked-label">🔒 ${escapeHtml(lockedText())}</span>
                    <button class="product-card__unlock-btn" type="button" data-view-content data-id="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}">
                        ${escapeHtml(viewContentText())}
                    </button>
                </div>`
            : "";

        return `
            <article class="product-card" data-category="${escapeHtml(p.category)}" data-product-id="${escapeHtml(productId)}" data-search-text="${escapeAttribute(searchableText)}">
                <div class="product-card__top">
                    <div class="product-icon" aria-hidden="true">${escapeHtml(p.icon)}</div>
                    <div class="product-badges">${badges}</div>
                    <button class="product-card__save" type="button" data-save-product
                        data-id="${escapeHtml(productId)}" data-name="${escapeHtml(p.name)}"
                        aria-pressed="${isSaved}" aria-label="${escapeHtml(savedLabel + ": " + p.name)}">
                        <span class="product-card__save-icon" data-save-icon aria-hidden="true">${isSaved ? "♥" : "♡"}</span>
                        <span data-save-label>${escapeHtml(savedLabel)}</span>
                    </button>
                </div>
                <h3>${escapeHtml(p.name)}</h3>
                <p>${escapeHtml(p.description)}</p>
                ${lockedRow}
                <div class="product-card__footer">
                    <strong>${AUD_FORMATTER.format(Number(p.price))}</strong>
                    <button class="cart-button" type="button" data-add-to-cart
                        data-id="${escapeHtml(p.id)}"
                        data-name="${escapeHtml(p.name)}"
                        data-price="${p.price}"
                        data-icon="${escapeHtml(p.icon)}">
                        <span aria-hidden="true">🛒</span> ${escapeHtml(addToCartText())}
                    </button>
                </div>
            </article>`;
    }

    /* ---- Locked digital content modal ---- */

    let modalReturnFocus = null;

    function closeContentModal() {
        const modal = document.getElementById("hm-content-modal");
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        const returnTarget = modalReturnFocus;
        modalReturnFocus = null;
        if (returnTarget && document.contains(returnTarget) && typeof returnTarget.focus === "function") {
            returnTarget.focus();
        }
    }

    function ensureContentModal() {
        let modal = document.getElementById("hm-content-modal");
        if (modal) return modal;

        modal = document.createElement("div");
        modal.id = "hm-content-modal";
        modal.className = "hm-content-modal";
        modal.hidden = true;
        modal.innerHTML = `
            <div class="hm-content-modal__backdrop" data-close-content-modal></div>
            <div class="hm-content-modal__box" role="dialog" aria-modal="true" aria-labelledby="hm-content-modal-title" aria-describedby="hm-content-modal-body">
                <button type="button" class="hm-content-modal__close" data-close-content-modal aria-label="Close">&times;</button>
                <h3 id="hm-content-modal-title"></h3>
                <div id="hm-content-modal-body" class="hm-content-modal__body"></div>
            </div>`;
        document.body.appendChild(modal);

        modal.querySelectorAll("[data-close-content-modal]").forEach((el) => {
            el.addEventListener("click", closeContentModal);
        });

        modal.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                closeContentModal();
                return;
            }
            if (event.key !== "Tab") return;

            const focusable = Array.from(modal.querySelectorAll(
                'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )).filter((element) => !element.hidden);
            if (!focusable.length) {
                event.preventDefault();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });

        return modal;
    }

    function showContentModal(title, bodyHtml, returnFocusTarget) {
        const modal = ensureContentModal();
        if (modal.hidden) modalReturnFocus = returnFocusTarget || document.activeElement;
        modal.querySelector("#hm-content-modal-title").textContent = title;
        modal.querySelector("#hm-content-modal-body").innerHTML = bodyHtml;
        modal.hidden = false;
        const closeButton = modal.querySelector(".hm-content-modal__close");
        closeButton.setAttribute("aria-label", modalText("close") || "Close");
        closeButton.focus();
    }

    async function handleViewContent(id, name) {
        const returnFocusTarget = document.activeElement;
        if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
            const redirectTarget = "marketplace.html";
            window.location.href = "login.html?redirect=" + encodeURIComponent(redirectTarget);
            return;
        }

        try {
            const response = await fetch(API_BASE + "/products/" + encodeURIComponent(id) + "/content", {
                headers: { Authorization: "Bearer " + getToken() }
            });

            if (response.status === 403) {
                showContentModal(
                    name,
                    `<p class="hm-content-modal__locked">🔒 ${escapeHtml(modalText("locked"))}</p>`,
                    returnFocusTarget
                );
                return;
            }

            if (!response.ok) {
                showContentModal(name, `<p class="hm-content-modal__locked">${escapeHtml(modalText("loadError"))}</p>`, returnFocusTarget);
                return;
            }

            const data = await response.json();
            showContentModal(name, `<div class="hm-content-modal__text">${escapeHtml(data.content || "")}</div>`, returnFocusTarget);
        } catch (err) {
            showContentModal(name, `<p class="hm-content-modal__locked">${escapeHtml(modalText("networkError"))}</p>`, returnFocusTarget);
        }
    }

    function wireViewContentButtons() {
        document.querySelectorAll("[data-view-content]").forEach((btn) => {
            if (btn._contentBound) return;
            btn._contentBound = true;
            btn.addEventListener("click", () => {
                handleViewContent(btn.dataset.id, btn.dataset.name);
            });
        });
    }

    function updateItemCount(n) {
        const el = document.querySelector(".item-count");
        if (!el) return;

        const lang = currentLang();
        if (lang === "en" || !ITEM_UNIT[lang]) {
            el.textContent = n + (n === 1 ? " item" : " items");
        } else {
            el.textContent = n + ITEM_UNIT[lang];
        }
    }

    function activeCategory() {
        const active = document.querySelector(".category-pill--active");
        return active ? active.dataset.category : "all";
    }

    function applyCategoryFilter() {
        const category = activeCategory();
        const cards = document.querySelectorAll(".product-card");
        let visible = 0;
        const savedCount = document.querySelector("[data-saved-count]");
        if (savedCount) {
            const availableSavedCount = Array.from(cards).filter((card) => savedProductIds.has(card.dataset.productId)).length;
            savedCount.textContent = availableSavedCount ? "(" + availableSavedCount + ")" : "";
        }

        const savedFilter = document.querySelector("[data-saved-filter]");
        const savedOnly = !!savedFilter && savedFilter.getAttribute("aria-pressed") === "true";

        const searchInput = document.querySelector("[data-product-search]");
        const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";
        cards.forEach((card) => {
            const matchesCategory = category === "all" || card.dataset.category === category;
            const matchesSaved = !savedOnly || savedProductIds.has(card.dataset.productId);
            const matchesSearch = !searchTerm || (card.dataset.searchText || "").toLowerCase().includes(searchTerm);
            const match = matchesCategory && matchesSaved && matchesSearch;
            card.style.display = match ? "" : "none";
            if (match) visible++;
        });

        const grid = document.querySelector(".product-grid");
        let emptyState = grid && grid.querySelector(".marketplace-saved-empty");
        const catalogueMessage = grid && grid.querySelector(".marketplace-empty-state");
        if (visible === 0 && grid && !catalogueMessage && (savedOnly || searchTerm)) {
            if (!emptyState) {
                emptyState = document.createElement("p");
                emptyState.className = "marketplace-saved-empty";
                emptyState.setAttribute("role", "status");
                emptyState.style.gridColumn = "1 / -1";
                grid.appendChild(emptyState);
            }
            const lang = currentLang();
            const message = savedOnly
                ? (savedProductIds.size > 0 ? SAVED_PRODUCT_TEXT.noMatches : SAVED_PRODUCT_TEXT.empty)
                : SEARCH_TEXT.noMatches;
            emptyState.textContent = message[lang] || message.en;
        } else if (emptyState) {
            emptyState.remove();
        }

        updateItemCount(visible);
    }

    const SEARCH_TEXT = {
        noMatches: {
            en: "No products match your search. Try another keyword.",
            zh: "没有符合搜索条件的商品，请尝试其他关键词。",
            ja: "検索に一致する商品はありません。別のキーワードをお試しください。",
            ko: "검색어와 일치하는 상품이 없습니다. 다른 키워드를 입력해 보세요."
        }
    };

    const CATEGORY_NAME_TEXT = {
        all: { zh: "全部商品", ja: "すべての商品", ko: "전체 상품" },
        "heart-health": { zh: "心脏健康", ja: "心臓の健康", ko: "심장 건강" },
        "brain-health": { zh: "大脑健康", ja: "脳の健康", ko: "두뇌 건강" },
        "digestive-health": { zh: "消化健康", ja: "消化の健康", ko: "소화 건강" },
        "immune-health": { zh: "免疫健康", ja: "免疫の健康", ko: "면역 건강" },
        "sleep": { zh: "睡眠", ja: "睡眠", ko: "수면" },
        "energy": { zh: "精力", ja: "エネルギー", ko: "에너지" },
        "bone-joint": { zh: "骨骼与关节", ja: "骨と関節", ko: "뼈 및 관절" },
        "weight-management": { zh: "体重管理", ja: "体重管理", ko: "체중 관리" },
        "healthy-foods": { zh: "健康食品", ja: "ヘルシーフード", ko: "건강식품" }
    };

    function categoryLabel(id, fallbackName) {
        const lang = currentLang();
        const entry = CATEGORY_NAME_TEXT[id];
        return entry && entry[lang] ? entry[lang] : fallbackName;
    }

    function renderCategoryPills(categories) {
        const container = document.querySelector(".category-tabs");
        if (!container || !Array.isArray(categories)) return;

        const pillsHtml = categories
            .map(
                (c) =>
                    `<button class="category-pill" type="button" data-category="${escapeHtml(c.id)}">
                        <span aria-hidden="true">${escapeHtml(c.icon)}</span> ${escapeHtml(categoryLabel(c.id, c.name))}
                    </button>`
            )
            .join("");

        container.innerHTML =
            `<button class="category-pill category-pill--active" type="button" data-category="all">${escapeHtml(categoryLabel("all", "All Products"))}</button>` +
            pillsHtml;
    }

    function wireSavedProductControls() {
        const savedFilter = document.querySelector("[data-saved-filter]");
        if (savedFilter && !savedFilter._savedFilterBound) {
            savedFilter._savedFilterBound = true;
            savedFilter.addEventListener("click", () => {
                const isPressed = savedFilter.getAttribute("aria-pressed") === "true";
                savedFilter.setAttribute("aria-pressed", String(!isPressed));
                applyCategoryFilter();
            });
        }

        document.querySelectorAll("[data-save-product]").forEach((button) => {
            if (button._savedProductBound) return;
            button._savedProductBound = true;
            button.addEventListener("click", () => {
                const id = button.dataset.id;
                if (!id) return;
                const isSaved = savedProductIds.has(id);
                if (isSaved) savedProductIds.delete(id);
                else savedProductIds.add(id);
                const persisted = persistSavedProductIds();
                const status = document.querySelector("[data-saved-status]");
                if (status) {
                    status.hidden = persisted;
                    status.textContent = persisted ? "" : (SAVED_PRODUCT_TEXT.storageUnavailable[currentLang()] || SAVED_PRODUCT_TEXT.storageUnavailable.en);
                }

                updateSavedProductButtons();
                applyCategoryFilter();
            });
        });
    }

    function wireCategoryFilters() {
        const pills = document.querySelectorAll(".category-pill");
        if (!pills.length) return;

        const searchInput = document.querySelector("[data-product-search]");
        if (searchInput && !searchInput._filterBound) {
            searchInput._filterBound = true;
            searchInput.addEventListener("input", applyCategoryFilter);
        }

        pills.forEach((pill) => {
            if (pill._filterBound) return;
            pill._filterBound = true;

            pill.addEventListener("click", () => {
                pills.forEach((p) => p.classList.remove("category-pill--active"));
                pill.classList.add("category-pill--active");
                applyCategoryFilter();
            });
        });
    }

    async function loadCategories() {
        if (typeof API_BASE === "undefined") return;
        try {
            const response = await fetch(API_BASE + "/categories");
            if (!response.ok) return;
            const categories = await response.json();
            const marketplaceCategories = Array.isArray(categories)
                ? categories.filter((category) => category.id !== "healthy-kids-world")
                : [];
            if (marketplaceCategories.length) {
                renderCategoryPills(marketplaceCategories);
            }
        } catch (err) {
            // backend unreachable — keep the static fallback pills already in the HTML
        }
    }

    function showCatalogueMessage(grid, kind) {
        const lang = currentLang();
        const message = CATALOGUE_MESSAGES[kind][lang] || CATALOGUE_MESSAGES[kind].en;
        grid.innerHTML = '<p class="marketplace-empty-state" role="status" style="grid-column:1/-1;text-align:center;padding:2rem 1rem;">' + escapeHtml(message) + '</p>';
        updateItemCount(0);
    }

    async function loadProducts() {
        const grid = document.querySelector(".product-grid");
        if (!grid) return;

        // Clear any previous render immediately; never leave stale sample cards visible.
        grid.innerHTML = "";
        updateItemCount(0);
        const savedCount = document.querySelector("[data-saved-count]");
        if (savedCount) savedCount.textContent = "";
        wireCategoryFilters();
        wireSavedProductControls();
        await loadCategories();
        wireCategoryFilters();

        if (typeof API_BASE === "undefined") {
            showCatalogueMessage(grid, "unavailable");
            return;
        }

        let products;
        try {
            const response = await fetch(API_BASE + "/products?lang=" + encodeURIComponent(currentLang()));
            if (!response.ok) {
                showCatalogueMessage(grid, "unavailable");
                return;
            }
            products = await response.json();
        } catch (err) {
            showCatalogueMessage(grid, "unavailable");
            return;
        }

        // Healthy Kids World video/PDF products have their own storefront and
        // account library; keep them out of the general health marketplace.
        products = Array.isArray(products)
            ? products.filter((product) => !["digital_video", "digital_pdf", "digital_bundle"].includes(product.content_type))
            : [];

        if (!Array.isArray(products) || products.length === 0) {
            showCatalogueMessage(grid, "empty");
            return;
        }

        grid.innerHTML = products.map(renderCard).join("");
        wireCategoryFilters();
        wireViewContentButtons();
        wireSavedProductControls();
        applyCategoryFilter();

        if (window.HMCart && typeof window.HMCart.rebind === "function") {
            window.HMCart.rebind();
        }
    }

    
    const CHECKOUT_MESSAGES = {
        paid: {
            en: "Payment confirmed. Thank you — your order has been recorded.",
            zh: "付款已确认。感谢您，订单已记录。",
            ja: "お支払いを確認しました。ご注文を受け付けました。",
            ko: "결제가 확인되었습니다. 주문이 접수되었습니다."
        },
        pending: {
            en: "Your checkout has returned, but payment is not confirmed yet. You can check again in a moment.",
            zh: "您已返回商城，但付款尚未确认。请稍后再次检查。",
            ja: "決済画面から戻りましたが、まだ支払いを確認できません。少ししてから再確認できます。",
            ko: "결제 페이지에서 돌아왔지만 아직 결제가 확인되지 않았습니다. 잠시 후 다시 확인해 주세요."
        },
        canceled: {
            en: "Checkout was canceled. Your cart has been kept unchanged.",
            zh: "结账已取消，购物车内容保持不变。",
            ja: "決済はキャンセルされました。カートの内容はそのままです。",
            ko: "결제가 취소되었습니다. 장바구니 내용은 그대로 유지됩니다."
        },
        unavailable: {
            en: "We could not verify this order from the current browser session. Please log in or contact support with your order reference.",
            zh: "当前浏览器会话无法验证此订单。请登录或联系支持人员，并提供订单编号。",
            ja: "現在のブラウザーセッションでは注文を確認できません。ログインするか、注文番号を添えてサポートにお問い合わせください。",
            ko: "현재 브라우저 세션에서 주문을 확인할 수 없습니다. 로그인하거나 주문 번호와 함께 지원팀에 문의해 주세요."
        },
        error: {
            en: "We could not reach the payment service to verify this order. Your cart has not been cleared; please try again.",
            zh: "暂时无法连接付款服务来验证订单。购物车未清空，请重试。",
            ja: "注文確認のため決済サービスに接続できませんでした。カートは空にしていません。もう一度お試しください。",
            ko: "주문 확인을 위해 결제 서비스에 연결할 수 없습니다. 장바구니는 비우지 않았습니다. 다시 시도해 주세요."
        },
        retry: { en: "Check payment again", zh: "再次检查付款", ja: "支払いを再確認", ko: "결제 다시 확인" }
    };

    function checkoutText(key) {
        const lang = currentLang();
        return (CHECKOUT_MESSAGES[key] && CHECKOUT_MESSAGES[key][lang]) || CHECKOUT_MESSAGES[key].en;
    }

    function showCheckoutResult(message, retry) {
        const host = document.querySelector(".marketplace-page") || document.body;
        let panel = document.getElementById("hm-checkout-result");
        if (!panel) {
            panel = document.createElement("section");
            panel.id = "hm-checkout-result";
            panel.className = "marketplace-empty-state";
            panel.setAttribute("role", "status");
            panel.setAttribute("aria-live", "polite");
            host.insertBefore(panel, host.firstChild);
        }
        panel.textContent = message;
        if (retry) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "button";
            button.textContent = checkoutText("retry");
            button.addEventListener("click", retry);
            panel.appendChild(button);
        }
    }

    function readPendingOrder() {
        try {
            const raw = window.sessionStorage.getItem("hm_pending_marketplace_order");
            const value = raw ? JSON.parse(raw) : null;
            if (!value || typeof value.orderId !== "string" || !Array.isArray(value.items)) return null;
            return value;
        } catch (err) {
            return null;
        }
    }

    function clearPendingOrder() {
        try {
            window.sessionStorage.removeItem("hm_pending_marketplace_order");
        } catch (err) {
            // The order credential remains scoped to this tab and expires with the tab.
        }
    }

    function clearCheckoutIdempotencyKey() {
        try {
            window.localStorage.removeItem("hm_checkout_idempotency_v1");
        } catch (err) {
            // Keep the UI usable when browser storage is unavailable.
        }
    }

    function removePurchasedQuantities(purchasedItems) {
        if (!window.HMCart || typeof window.HMCart.getItems !== "function") return;
        purchasedItems.forEach((purchased) => {
            const productId = String(purchased.productId || "");
            const quantity = Number(purchased.quantity);
            if (!productId || !Number.isInteger(quantity) || quantity < 1) return;
            const current = window.HMCart.getItems().find((item) => item.id === productId);
            if (!current) return;
            window.HMCart.setQty(productId, current.qty - quantity);
        });
    }

    async function verifyMarketplaceOrder(orderId, pendingOrder) {
        const headers = {};
        if (typeof getToken === "function" && getToken()) {
            headers.Authorization = "Bearer " + getToken();
        }
        if (pendingOrder && pendingOrder.accessToken) {
            headers["X-Order-Access-Token"] = pendingOrder.accessToken;
        }

        const response = await fetch(API_BASE + "/payments/orders/" + encodeURIComponent(orderId) + "/verify", {
            method: "POST",
            headers
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
            if (response.status === 404 || response.status === 401) {
                showCheckoutResult(checkoutText("unavailable"));
                return;
            }
            throw new Error("Order verification failed.");
        }

        if (data && data.status === "paid") {
            if (pendingOrder && Array.isArray(pendingOrder.items)) {
                removePurchasedQuantities(pendingOrder.items);
            }
            if (pendingOrder && pendingOrder.accessToken) {
                retainGuestOrderCredential(pendingOrder);
            } else {
                clearPendingOrder();
            }
            clearCheckoutIdempotencyKey();
            showCheckoutResult(checkoutText("paid"));
            loadGuestOrderTracking();
            return;
        }

        if (pendingOrder && pendingOrder.accessToken) retainGuestOrderCredential(pendingOrder);
        showCheckoutResult(checkoutText("pending"), () => {
            verifyMarketplaceOrder(orderId, pendingOrder).catch(() => {
                showCheckoutResult(checkoutText("error"), () => verifyMarketplaceOrder(orderId, pendingOrder).catch(() => showCheckoutResult(checkoutText("error"))));
            });
        });
    }

    async function handleCheckoutReturn() {
        const params = new URLSearchParams(window.location.search);
        const checkoutState = params.get("checkout");
        if (!checkoutState) return;

        params.delete("checkout");
        const remainingQuery = params.toString();
        window.history.replaceState({}, "", window.location.pathname + (remainingQuery ? "?" + remainingQuery : "") + window.location.hash);

        if (checkoutState === "canceled") {
            clearPendingOrder();
            clearCheckoutIdempotencyKey();
            showCheckoutResult(checkoutText("canceled"));
            return;
        }
        if (checkoutState !== "success") return;

        const pendingOrder = readPendingOrder();
        const orderIdFromUrl = params.get("order");
        const orderId = orderIdFromUrl || (pendingOrder && pendingOrder.orderId);
        if (!orderId || (pendingOrder && pendingOrder.orderId !== orderId)) {
            showCheckoutResult(checkoutText("unavailable"));
            return;
        }
        checkoutReturnInProgress = true;
        try {
            await verifyMarketplaceOrder(orderId, pendingOrder);
        } catch (err) {
            showCheckoutResult(checkoutText("error"), () => {
                verifyMarketplaceOrder(orderId, pendingOrder).catch(() => showCheckoutResult(checkoutText("error")));
            });
        } finally {
            checkoutReturnInProgress = false;
            loadGuestOrderTracking();
        }
    }



    const GUEST_ORDER_TEXT = {
        en: { eyebrow:"GUEST CHECKOUT", title:"Track your order", intro:"Your order details are available in this browser tab.", loading:"Loading your order…", unavailable:"We could not retrieve this order. Check that you are using the same browser tab from checkout.", refresh:"Refresh", clear:"Forget this order on this tab" },
        zh: { eyebrow:"访客结账", title:"追踪订单", intro:"订单信息保存在当前浏览器标签页中。", loading:"正在加载订单…", unavailable:"无法读取此订单。请使用结账时的同一个浏览器标签页。", refresh:"刷新", clear:"清除此标签页中的订单" },
        ja: { eyebrow:"ゲスト購入", title:"注文を追跡", intro:"注文情報はこのブラウザータブで確認できます。", loading:"注文を読み込んでいます…", unavailable:"注文を取得できません。同じブラウザータブで開いているか確認してください。", refresh:"更新", clear:"このタブから注文情報を削除" },
        ko: { eyebrow:"비회원 결제", title:"주문 추적", intro:"주문 정보는 현재 브라우저 탭에서 확인할 수 있습니다.", loading:"주문을 불러오는 중…", unavailable:"주문을 불러올 수 없습니다. 결제할 때 사용한 동일한 브라우저 탭인지 확인하세요.", refresh:"새로고침", clear:"이 탭에서 주문 정보 지우기" }
    };
    function guestOrderText(key) {
        const lang=currentLang();
        return (GUEST_ORDER_TEXT[lang] && GUEST_ORDER_TEXT[lang][key]) || GUEST_ORDER_TEXT.en[key] || key;
    }
    function readGuestOrderCredential() {
        const value=readPendingOrder();
        return value && typeof value.accessToken==="string" && value.accessToken.length>=20 ? value : null;
    }
    function retainGuestOrderCredential(order) {
        if(!order || !order.orderId || !order.accessToken) return;
        try {
            window.sessionStorage.setItem("hm_pending_marketplace_order",JSON.stringify({
                orderId:String(order.orderId),
                accessToken:String(order.accessToken),
                items:[]
            }));
        } catch (_) {
            // The order can still be checked during the current page view.
        }
    }
    let checkoutReturnInProgress = false;
    async function loadGuestOrderTracking() {
        if (checkoutReturnInProgress) return;
        const panel=document.getElementById("hm-guest-order-tracking");
        if(!panel) return;
        const credential=readGuestOrderCredential();
        const loggedIn=typeof isLoggedIn==="function" && isLoggedIn();
        if(!credential || loggedIn){panel.hidden=true;return;}
        panel.hidden=false;
        const eyebrow=panel.querySelector("[data-guest-order-label='eyebrow']");
        const title=panel.querySelector("#hm-guest-order-title");
        const intro=panel.querySelector("[data-guest-order-label='intro']");
        const refresh=panel.querySelector("[data-guest-order-refresh]");
        if(eyebrow) eyebrow.textContent=guestOrderText("eyebrow");
        if(title) title.textContent=guestOrderText("title");
        if(intro) intro.textContent=guestOrderText("intro");
        if(refresh) refresh.textContent=guestOrderText("refresh");
        const content=panel.querySelector("[data-guest-order-content]");
        if(!content) return;
        content.setAttribute("aria-busy","true");
        content.textContent=guestOrderText("loading");
        try {
            const response=await fetch(API_BASE+"/payments/orders/"+encodeURIComponent(credential.orderId)+"/verify",{
                method:"POST",
                headers:{"X-Order-Access-Token":credential.accessToken},
                cache:"no-store"
            });
            if(!response.ok) throw new Error("Guest order lookup failed");
            const order=await response.json();
            content.replaceChildren();
            content.appendChild(renderOrderCard(order));
            const forget=document.createElement("button");
            forget.type="button";
            forget.className="hm-order-history__refresh hm-guest-order-tracking__forget";
            forget.textContent=guestOrderText("clear");
            forget.addEventListener("click",()=>{
                clearPendingOrder();
                panel.hidden=true;
            });
            content.appendChild(forget);
        } catch (_) {
            content.textContent=guestOrderText("unavailable");
        } finally {
            content.setAttribute("aria-busy","false");
        }
    }
    function wireGuestOrderTracking() {
        const refresh=document.querySelector("[data-guest-order-refresh]");
        if(refresh && !refresh._guestOrderBound){refresh._guestOrderBound=true;refresh.addEventListener("click",loadGuestOrderTracking);}
        loadGuestOrderTracking();
    }

    /* ---- Authenticated customer order history ---- */
    const ORDER_TEXT = {
        en: { title:"My Orders", intro:"Review payment and delivery progress for your purchases.", refresh:"Refresh", loading:"Loading your orders…", empty:"You have no orders yet.", unavailable:"We could not load your orders. Please try again.", login:"Log in to view your order history.", order:"Order", placed:"Placed", payment:"Payment", delivery:"Delivery", items:"Items", paid:"Paid", pending:"Pending", canceled:"Canceled", preparing:"Preparing", shipped:"Shipped", delivered:"Delivered", carrier:"Carrier", tracking:"Tracking number", track:"Track delivery", shippedAt:"Shipped", deliveredAt:"Delivered" },
        zh: { title:"我的订单", intro:"查看购买订单的付款与配送进度。", refresh:"刷新", loading:"正在加载订单…", empty:"目前没有订单。", unavailable:"无法加载订单，请重试。", login:"登录后即可查看订单记录。", order:"订单", placed:"下单时间", payment:"付款", delivery:"配送", items:"商品", paid:"已付款", pending:"处理中", canceled:"已取消", preparing:"准备中", shipped:"已发货", delivered:"已送达", carrier:"承运商", tracking:"追踪号码", track:"追踪配送", shippedAt:"发货时间", deliveredAt:"送达时间" },
        ja: { title:"注文履歴", intro:"購入の支払い状況と配送状況を確認できます。", refresh:"更新", loading:"注文を読み込んでいます…", empty:"注文はまだありません。", unavailable:"注文を読み込めませんでした。もう一度お試しください。", login:"注文履歴を見るにはログインしてください。", order:"注文", placed:"注文日", payment:"支払い", delivery:"配送", items:"商品", paid:"支払い済み", pending:"処理中", canceled:"キャンセル", preparing:"準備中", shipped:"発送済み", delivered:"配達済み", carrier:"配送会社", tracking:"追跡番号", track:"配送を追跡", shippedAt:"発送日", deliveredAt:"配達日" },
        ko: { title:"내 주문", intro:"구매한 상품의 결제 및 배송 진행 상황을 확인하세요.", refresh:"새로고침", loading:"주문을 불러오는 중…", empty:"아직 주문이 없습니다.", unavailable:"주문을 불러오지 못했습니다. 다시 시도해 주세요.", login:"주문 내역을 보려면 로그인하세요.", order:"주문", placed:"주문일", payment:"결제", delivery:"배송", items:"상품", paid:"결제 완료", pending:"처리 중", canceled:"취소됨", preparing:"준비 중", shipped:"배송됨", delivered:"배달 완료", carrier:"배송사", tracking:"운송장 번호", track:"배송 추적", shippedAt:"발송일", deliveredAt:"배송 완료일" }
    };
    function orderText(key) {
        const lang = currentLang();
        return (ORDER_TEXT[lang] && ORDER_TEXT[lang][key]) || ORDER_TEXT.en[key] || key;
    }
    function safeTrackingUrl(value) {
        try { const url = new URL(value); return url.protocol === "https:" ? url.href : null; }
        catch (_) { return null; }
    }
    function orderDate(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(currentLang()==="en" ? "en-AU" : currentLang(), {dateStyle:"medium"}).format(date);
    }
    function appendOrderField(parent, label, value) {
        if (!value) return;
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = label + ": ";
        p.append(strong, document.createTextNode(String(value)));
        parent.appendChild(p);
    }
    function renderOrderCard(order) {
        const card = document.createElement("article");
        card.className = "hm-order-card";
        const top = document.createElement("div");
        top.className = "hm-order-card__top";
        const heading = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = orderText("order") + " #" + String(order.id || "").slice(0,8).toUpperCase();
        const placed = document.createElement("p");
        placed.textContent = orderText("placed") + ": " + orderDate(order.created_at);
        heading.append(title, placed);
        const total = document.createElement("strong");
        total.className = "hm-order-card__total";
        const currency = String(order.currency || "AUD").toUpperCase();
        try { total.textContent = new Intl.NumberFormat(currentLang()==="en" ? "en-AU" : currentLang(), {style:"currency",currency}).format(Number(order.amount_total)||0); }
        catch (_) { total.textContent = String(order.amount_total || 0) + " " + currency; }
        top.append(heading,total);
        card.appendChild(top);
        const status = document.createElement("div");
        status.className = "hm-order-card__status";
        const paymentKey = ["paid","pending","canceled"].includes(order.status) ? order.status : "pending";
        const deliveryKey = ["shipped","delivered","canceled"].includes(order.delivery_status) ? order.delivery_status : "preparing";
        for (const pair of [[orderText("payment"),orderText(paymentKey),paymentKey],[orderText("delivery"),orderText(deliveryKey),deliveryKey]]) {
            const p=document.createElement("p"), label=document.createElement("span"), value=document.createElement("b");
            label.textContent=pair[0]; value.textContent=pair[1]; value.className="is-"+pair[2]; p.append(label,value); status.appendChild(p);
        }
        card.appendChild(status);
        const itemSection=document.createElement("div"); itemSection.className="hm-order-card__items";
        const itemHeading=document.createElement("strong"); itemHeading.textContent=orderText("items");
        const list=document.createElement("ul");
        (Array.isArray(order.items)?order.items:[]).forEach(item=>{
            const li=document.createElement("li"), name=document.createElement("span"), qty=document.createElement("span");
            name.textContent=String(item && item.name || "Item"); qty.textContent="× "+(Number(item && (item.qty || item.quantity))||1);
            li.append(name,qty); list.appendChild(li);
        });
        itemSection.append(itemHeading,list); card.appendChild(itemSection);
        appendOrderField(card,orderText("carrier"),order.shipping_carrier);
        appendOrderField(card,orderText("tracking"),order.tracking_number);
        appendOrderField(card,orderText("shippedAt"),order.shipped_at ? orderDate(order.shipped_at) : null);
        appendOrderField(card,orderText("deliveredAt"),order.delivered_at ? orderDate(order.delivered_at) : null);
        const trackingUrl=safeTrackingUrl(order.tracking_url);
        if(trackingUrl){const a=document.createElement("a");a.className="hm-order-card__track";a.href=trackingUrl;a.target="_blank";a.rel="noopener noreferrer";a.textContent=orderText("track");card.appendChild(a);}
        return card;
    }
    async function loadOrderHistory() {
        const panel=document.getElementById("hm-order-history");
        if(!panel) return;
        const title=panel.querySelector("#hm-order-history-title");
        const intro=panel.querySelector("[data-order-i18n='intro']");
        const refresh=panel.querySelector("[data-order-refresh]");
        if(title) title.textContent=orderText("title");
        if(intro) intro.textContent=orderText("intro");
        if(refresh) refresh.textContent=orderText("refresh");
        if(typeof isLoggedIn!=="function" || !isLoggedIn() || typeof getToken!=="function" || !getToken()){panel.hidden=true;return;}
        panel.hidden=false;
        const content=panel.querySelector("[data-order-content]");
        if(!content) return;
        content.setAttribute("aria-busy","true");
        content.textContent=orderText("loading");
        try {
            const response=await fetch(API_BASE+"/payments/orders",{headers:{Authorization:"Bearer "+getToken()},cache:"no-store"});
            if(response.status===401){content.textContent=orderText("login");return;}
            if(!response.ok) throw new Error("Order history request failed");
            const orders=await response.json();
            content.replaceChildren();
            if(!Array.isArray(orders)||!orders.length){content.textContent=orderText("empty");return;}
            orders.forEach(order=>content.appendChild(renderOrderCard(order)));
        } catch (_) {content.textContent=orderText("unavailable");}
        finally {content.setAttribute("aria-busy","false");}
    }
    function wireOrderHistory() {
        const refresh=document.querySelector("[data-order-refresh]");
        if(refresh && !refresh._orderBound){refresh._orderBound=true;refresh.addEventListener("click",loadOrderHistory);}
        loadOrderHistory();
    }

    window.addEventListener("storage", handleSavedProductsStorage);

    document.addEventListener("DOMContentLoaded", loadProducts);
    document.addEventListener("DOMContentLoaded", handleCheckoutReturn);
    document.addEventListener("DOMContentLoaded", wireOrderHistory);
    document.addEventListener("DOMContentLoaded", wireGuestOrderTracking);

    // Re-fetch in the new language and re-render whenever the user
    // switches language, so product names/descriptions/badges/buttons
    // all update live without needing a page reload.
    document.addEventListener("hm:languagechange", loadProducts);
    document.addEventListener("hm:languagechange", loadOrderHistory);
    document.addEventListener("hm:languagechange", loadGuestOrderTracking);
})();
