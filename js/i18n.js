/* ===================================
   health management
   Language switcher + translation engine
   - Persists chosen language in localStorage so it applies on every page
   - Injects an accessible language dropdown on pages that don't already
     have one (same pattern as the cart icon)
   - Translates any element carrying a data-i18n="key" attribute using
     the dictionaries in js/i18n/translations.js
   - Also relabels the dynamically-rendered login/account nav area from
     js/auth.js
=================================== */

(function () {
    "use strict";

    var STORAGE_KEY = "hm_lang";
    var BRAND_NAME = "Health Management";

    var LANGUAGES = [
        { code: "en", flag: "🇺🇸", label: "English", short: "EN" },
        { code: "zh", flag: "🇨🇳", label: "中文", short: "中文" },
        { code: "ja", flag: "🇯🇵", label: "日本語", short: "日本語" },
        { code: "ko", flag: "🇰🇷", label: "한국어", short: "한국어" }
    ];

    var HTML_LANG = { en: "en", zh: "zh-CN", ja: "ja", ko: "ko" };

    function getLanguage() {
        try {
            var stored = window.localStorage.getItem(STORAGE_KEY) || "en";
            return LANGUAGES.some(function (item) { return item.code === stored; }) ? stored : "en";
        } catch (err) {
            return "en";
        }
    }

    function setLanguage(code) {
        try {
            window.localStorage.setItem(STORAGE_KEY, code);
        } catch (err) {
            /* localStorage unavailable — language just won't persist */
        }
        applyLanguage(code);
    }

    function findLang(code) {
        for (var i = 0; i < LANGUAGES.length; i++) {
            if (LANGUAGES[i].code === code) return LANGUAGES[i];
        }
        return LANGUAGES[0];
    }

    /* --------------------------------
       Dropdown (inject if missing, otherwise normalize)
    -------------------------------- */

    var toggleBtn, menuEl, currentFlagEl, currentLabelEl;

    function isInSubfolder() {
        return /\/(fitness|legal)\//.test(window.location.pathname);
    }

    function ensureLanguageDropdown() {
        var navContainer = document.querySelector("header .nav-container");
        if (!navContainer) return;

        var actions = navContainer.querySelector(".nav-actions");
        if (!actions) {
            actions = document.createElement("div");
            actions.className = "nav-actions nav-actions--injected";
            navContainer.appendChild(actions);
        }

        var wrapper = actions.querySelector(".language-dropdown");
        if (!wrapper) {
            wrapper = document.createElement("div");
            wrapper.className = "language-dropdown";
            actions.appendChild(wrapper);
        }

        // Always rebuild the internals so every page shares the same
        // accessible, click-driven markup regardless of what (if
        // anything) was hand-written in that page's HTML.
        wrapper.innerHTML =
            '<button type="button" class="btn-language" id="lang-toggle" aria-controls="lang-menu" aria-expanded="false" aria-label="EN, Change language">' +
                '<span id="lang-current-flag">🌐</span> <span id="lang-current-label">EN</span>' +
            '</button>' +
            '<div class="language-menu" id="lang-menu"></div>';

        menuEl = wrapper.querySelector("#lang-menu");

        LANGUAGES.forEach(function (lang) {
            var item = document.createElement("button");
            item.type = "button";
            item.setAttribute("data-lang", lang.code);
            item.setAttribute("aria-pressed", "false");
            item.innerHTML =
                '<span>' + lang.flag + ' ' + lang.label + '</span>' +
                '<span class="lang-check" aria-hidden="true">✓</span>';

            item.addEventListener("click", function () {
                setLanguage(lang.code);
                closeMenu();
                toggleBtn.focus();
            });

            menuEl.appendChild(item);
        });

        toggleBtn = wrapper.querySelector("#lang-toggle");
        currentFlagEl = wrapper.querySelector("#lang-current-flag");
        currentLabelEl = wrapper.querySelector("#lang-current-label");

        toggleBtn.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            menuEl.classList.contains("is-open") ? closeMenu() : openMenu();
        });

        document.addEventListener("click", function (e) {
            if (!wrapper.contains(e.target)) closeMenu();
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && menuEl && menuEl.classList.contains("is-open")) {
                closeMenu();
                toggleBtn.focus();
            }
        });
    }

    function openMenu() {
        if (!menuEl) return;
        menuEl.classList.add("is-open");
        toggleBtn.setAttribute("aria-expanded", "true");
    }

    function closeMenu() {
        if (!menuEl) return;
        menuEl.classList.remove("is-open");
        if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
    }

    /* --------------------------------
       Translation
    -------------------------------- */

    function applyLanguage(code) {
        var lang = findLang(code);
        var dict = window.I18N && window.I18N[code] ? window.I18N[code] : {};

        document.documentElement.setAttribute("lang", HTML_LANG[code] || "en");

        if (currentFlagEl) currentFlagEl.textContent = lang.flag;
        if (currentLabelEl) currentLabelEl.textContent = lang.short;

        if (menuEl) {
            menuEl.querySelectorAll("button[data-lang]").forEach(function (a) {
                var active = a.getAttribute("data-lang") === code;
                a.classList.toggle("is-active", active);
                a.setAttribute("aria-pressed", active ? "true" : "false");
            });
        }

        restoreBrandName();

        translateElements(document, dict, code);
        restoreBrandName();

        // Keep the visible language code inside the accessible name so the
        // button's name contains its visible label in every supported language.
        var changeLanguageLabel = (code !== "en" && dict["a11y.changeLanguage"])
            ? dict["a11y.changeLanguage"]
            : "Change language";
        if (toggleBtn) toggleBtn.setAttribute("aria-label", lang.short + ", " + changeLanguageLabel);

        translateAuthSlot(dict, code);

        document.dispatchEvent(new CustomEvent("hm:languagechange", { detail: { lang: code } }));
    }

    function translateElements(root, dict, code) {
        var selector = "[data-i18n], [data-i18n-placeholder], [data-i18n-aria-label], [data-i18n-title]";
        var elements = [];
        if (root && root.nodeType === 1 && root.matches(selector)) elements.push(root);
        if (root && root.querySelectorAll) {
            root.querySelectorAll(selector).forEach(function (el) { elements.push(el); });
        }
        elements.forEach(function (el) {
            if (el.hasAttribute("data-i18n") && !isBrandNameElement(el)) {
                if (el.dataset.i18nOriginal === undefined) el.dataset.i18nOriginal = el.textContent.trim();
                var key = el.getAttribute("data-i18n");
                el.textContent = (code !== "en" && dict[key]) ? dict[key] : el.dataset.i18nOriginal;
            }
            ["placeholder", "aria-label", "title"].forEach(function (attribute) {
                var dataAttribute = "data-i18n-" + (attribute === "aria-label" ? "aria-label" : attribute);
                if (!el.hasAttribute(dataAttribute)) return;
                var originalKey = "i18n" + attribute.split("-").map(function (part) {
                    return part.charAt(0).toUpperCase() + part.slice(1);
                }).join("") + "Original";
                if (el.dataset[originalKey] === undefined) {
                    el.dataset[originalKey] = el.getAttribute(attribute) || "";
                }
                var translation = dict[el.getAttribute(dataAttribute)];
                el.setAttribute(attribute, code !== "en" && translation ? translation : el.dataset[originalKey]);
            });
        });
    }

    function isBrandNameElement(el) {
        return !!(el && el.closest && el.closest(".brand-name"));
    }

    function restoreBrandName() {
        document.querySelectorAll("header .brand-name").forEach(function (el) {
            if (el.textContent.trim() !== BRAND_NAME) {
                el.textContent = BRAND_NAME;
            }
        });
    }

    // js/auth.js renders the Log In button / account menu dynamically,
    // so it can't carry static data-i18n attributes. Relabel it here
    // whenever it's present. Falls back to whatever auth.js rendered
    // (English) when there's no translation, so this stays safe even
    // if auth.js changes its markup slightly.
    var AUTH_SLOT_EN_DEFAULTS = {
        "nav.login": "Log In",
        "nav.myAccount": "My Account",
        "nav.myAssessments": "My Assessments",
        "nav.myOrders": "My Orders",
        "nav.admin": "Admin Dashboard",
        "nav.logout": "Log Out"
    };

    function translateAuthSlot(dict, code) {
        var slot = document.getElementById("nav-auth-slot");
        if (!slot) return;

        // When switching to English, restore the known English defaults
        // directly rather than skipping — the slot's text may currently
        // be sitting in whatever language was last applied.
        var lookup = code === "en" ? AUTH_SLOT_EN_DEFAULTS : dict;

        var loginBtn = slot.querySelector(".btn-login");
        if (loginBtn && lookup["nav.login"] && loginBtn.textContent !== lookup["nav.login"]) {
            loginBtn.textContent = lookup["nav.login"];
        }

        var links = slot.querySelectorAll(".account-menu__dropdown a");
        if (links[0] && lookup["nav.myAccount"] && links[0].textContent !== lookup["nav.myAccount"]) {
            links[0].textContent = lookup["nav.myAccount"];
        }
        if (links[1] && lookup["nav.myAssessments"] && links[1].textContent !== lookup["nav.myAssessments"]) {
            links[1].textContent = lookup["nav.myAssessments"];
        }
        if (links[2] && lookup["nav.myOrders"] && links[2].textContent !== lookup["nav.myOrders"]) {
            links[2].textContent = lookup["nav.myOrders"];
        }
        var adminLink = slot.querySelector(".account-menu__dropdown a[href$='admin.html']");
        if (adminLink && lookup["nav.admin"] && adminLink.textContent !== lookup["nav.admin"]) {
            adminLink.textContent = lookup["nav.admin"];
        }

        var logoutBtn = slot.querySelector("#logout-btn");
        if (logoutBtn && lookup["nav.logout"] && logoutBtn.textContent !== lookup["nav.logout"]) {
            logoutBtn.textContent = lookup["nav.logout"];
        }
    }

    /* --------------------------------
       Init
    -------------------------------- */

    function init() {
        ensureLanguageDropdown();
        applyLanguage(getLanguage());

        // Translate controls and copy added after initial page load (for example,
        // order cards, admin tables and product results rendered from API data).
        if (document.body && window.MutationObserver) {
            var contentObserver = new MutationObserver(function (records) {
                var dict = (window.I18N && window.I18N[getLanguage()]) || {};
                records.forEach(function (record) {
                    record.addedNodes.forEach(function (node) {
                        if (node.nodeType === 1) translateElements(node, dict, getLanguage());
                    });
                });
            });
            contentObserver.observe(document.body, { childList: true, subtree: true });
        }

        // If auth.js (or anything else) re-renders the login/account
        // slot after we've already translated the page, re-apply.
        var slot = document.getElementById("nav-auth-slot");
        if (slot && window.MutationObserver) {
            var observer = new MutationObserver(function () {
                translateAuthSlot(
                    (window.I18N && window.I18N[getLanguage()]) || {},
                    getLanguage()
                );
            });
            observer.observe(slot, { childList: true, subtree: true });
        }

        window.addEventListener("storage", function (e) {
            if (e.key === STORAGE_KEY) applyLanguage(getLanguage());
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    window.HMLang = {
        get: getLanguage,
        set: setLanguage
    };
})();
