/* =========================================================
   Health Management — Assessment Paywall
   The form is always visible immediately on Member/VIP pages.
   Payment is only checked when the user clicks Submit: if they
   haven't paid for this tier yet, they are sent to login/checkout.
   Health answers are never saved in browser storage; they must be
   re-entered after returning from checkout.
========================================================= */

(function () {
    "use strict";

    // Clear any one-off assessment answers left by the previous browser-storage flow.
    try { sessionStorage.removeItem("hm_pending_assessment"); } catch (_) {}

    const PLAN_PRICES = { member: 200, vip: 100 };
    const PLAN_NAMES = {
        member: "Member One-off Wellness Review",
        vip: "VIP Expanded Wellness Review"
    };
    const PLAN_RANK = { free: 0, member: 1, vip: 2 };

    function planCheckoutStorageKey(plan) {
        return "hm_plan_checkout_idempotency_" + plan;
    }

    function getPlanCheckoutIdempotencyKey(plan) {
        const storageKey = planCheckoutStorageKey(plan);
        try {
            const existing = window.localStorage.getItem(storageKey);
            if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
            if (!window.crypto || typeof window.crypto.randomUUID !== "function") {
                throw new Error("Secure checkout is unavailable in this browser. Please use an up-to-date browser.");
            }
            const key = window.crypto.randomUUID();
            window.localStorage.setItem(storageKey, key);
            return key;
        } catch (err) {
            if (err && err.message && err.message.indexOf("Secure checkout") === 0) throw err;
            throw new Error("This browser cannot securely prepare checkout. Enable site storage and try again.");
        }
    }

    function clearPlanCheckoutIdempotencyKey(plan) {
        try { window.localStorage.removeItem(planCheckoutStorageKey(plan)); } catch (err) {}
    }

    function qs(name) {
        return new URLSearchParams(window.location.search).get(name);
    }

    function requiredTier() {
        // A dedicated page (assessment_member.html, assessment_vip.html) can
        // just declare its tier directly: <body data-tier="member">.
        // Falls back to ?unlock=member for the old single-page flow.
        return document.body.dataset.tier || qs("unlock");
    }

    function clearQueryParams() {
        const url = new URL(window.location.href);
        url.search = "";
        window.history.replaceState({}, "", url.toString());
    }

    function el(id) {
        return document.getElementById(id);
    }

    function showGate(message, showHomeLink) {
        el("assessment-gate").hidden = false;
        el("assessment-gate-message").textContent = message;
        el("assessment-gate-home-link").hidden = !showHomeLink;
        el("assessment-form").hidden = true;

        const debug = el("assessment-gate-debug");
        if (debug) {
            debug.textContent = "URL: " + window.location.pathname + window.location.search;
        }

        window.clearTimeout(showGate._timer);
        showGate._timer = window.setTimeout(function () {
            const homeLink = el("assessment-gate-home-link");
            if (homeLink && !el("assessment-gate").hidden) {
                homeLink.hidden = false;
            }
        }, 6000);
    }

    function hideGate() {
        if (!el("assessment-gate")) return;
        el("assessment-gate").hidden = true;
        el("assessment-form").hidden = false;
    }

    function withTimeout(promise, ms) {
        return Promise.race([
            promise,
            new Promise(function (_, reject) {
                window.setTimeout(function () { reject(new Error("timeout")); }, ms);
            })
        ]);
    }

    function planLabel(plan) {
        if (plan === "vip") return "✦ VIP Expanded Wellness Review unlocked";
        if (plan === "member") return "✦ Member One-off Wellness Review unlocked";
        return null;
    }

    function showTierBadge(plan) {
        const badge = el("assessment-tier-badge");
        if (!badge) return;
        const label = planLabel(plan);
        if (label) {
            badge.hidden = false;
            el("assessment-tier-label").textContent = label;
        } else {
            badge.hidden = true;
        }
    }

    async function authedRequest(path, options) {
        options = options || {};
        const headers = Object.assign(
            { "Content-Type": "application/json" },
            options.headers || {},
            { Authorization: "Bearer " + getToken() }
        );
        return apiRequest(path, Object.assign({}, options, { headers }));
    }

    async function refreshUser() {
        try {
            const me = await authedRequest("/auth/me");
            saveSession(getToken(), me);
            return me;
        } catch (err) {
            return null;
        }
    }

    async function startCheckout(plan, currentPage, form) {
        showGate("Redirecting you to secure checkout…", false);
        try {
            const successPath = document.body.dataset.tier
                ? "/" + currentPage
                : "/" + currentPage + "?unlock=" + plan;

            const idempotencyKey = getPlanCheckoutIdempotencyKey(plan);
            const data = await authedRequest("/payments/create-checkout-session", {
                method: "POST",
                headers: { "Idempotency-Key": idempotencyKey },
                body: JSON.stringify({
                    items: [{ id: "plan-" + plan, name: PLAN_NAMES[plan], price: PLAN_PRICES[plan], qty: 1 }],
                    success_path: successPath,
                    cancel_path: document.body.dataset.tier
                        ? "/" + currentPage + "?checkout=canceled"
                        : "/" + currentPage + "?unlock=" + encodeURIComponent(plan) + "&checkout=canceled"
                })
            });
            window.location.href = data.checkout_url;
        } catch (err) {
            if (err && /expired or was canceled/i.test(err.message || "")) {
                clearPlanCheckoutIdempotencyKey(plan);
            }
            showGate(err.message || "Couldn't start checkout. Please try again.", true);
        }
    }

    async function verifyOrderAndUnlock(orderId, tier) {
        const form = el("assessment-form");
        showGate("Confirming your payment…", false);
        try {
            const order = await authedRequest("/payments/orders/" + orderId + "/verify", { method: "POST" });

            if (order.status !== "paid") {
                showGate(
                    "We couldn't confirm your payment yet. If you completed checkout, please wait a moment and refresh this page.",
                    true
                );
                return;
            }

            const me = await refreshUser();
            clearPlanCheckoutIdempotencyKey(tier);
            clearQueryParams();
            hideGate();
            showTierBadge(me ? me.plan : tier);

            // Health answers are deliberately not restored from browser storage.
            // The user can re-enter the one-off submission after checkout.
        } catch (err) {
            showGate(err.message || "Couldn't confirm your payment.", true);
        }
    }

    /* ---------------------------------------------------------
       Called by assessment.js right when the Submit button is
       clicked, before it talks to the report-generation API.
       Returns true => go ahead and generate the report now.
       Returns false => access is being handled (redirecting to
       login or Stripe); assessment.js should stop and wait.
    --------------------------------------------------------- */
    window.checkAssessmentAccess = async function (form) {
        const tier = requiredTier();
        const currentPage = window.location.pathname.split("/").pop() || "assessment.html";

        if (!tier || tier === "free") return true;

        if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
            const redirectTarget = document.body.dataset.tier
                ? currentPage
                : currentPage + "?unlock=" + encodeURIComponent(tier);
            window.location.href = "login.html?redirect=" + encodeURIComponent(redirectTarget);
            return false;
        }

        let me;
        try {
            me = await withTimeout(refreshUser(), 20000);
        } catch (err) {
            if (typeof showAssessmentError === "function") {
                showAssessmentError(
                    "The server is taking a while to respond (it may be waking up from being idle). Please try again in a moment."
                );
            }
            return false;
        }

        if (me && (PLAN_RANK[me.plan] || 0) >= (PLAN_RANK[tier] || 0)) {
            showTierBadge(me.plan);
            return true;
        }

        await startCheckout(tier, currentPage, form);
        return false;
    };

    async function init() {
        const form = el("assessment-form");
        if (!form) return;

        const tier = requiredTier();
        const orderId = qs("order");
        const checkoutState = qs("checkout");

        showTierBadge(tier === "free" ? null : tier);

        if (checkoutState === "canceled" && tier) {
            clearPlanCheckoutIdempotencyKey(tier);
            clearQueryParams();
            showGate("Checkout was canceled. No payment was confirmed. You can try again when ready.", true);
            return;
        }

        if (orderId && tier && tier !== "free") {
            if (typeof isLoggedIn === "function" && isLoggedIn()) {
                await verifyOrderAndUnlock(orderId, tier);
            } else {
                clearQueryParams();
            }
        }
    }

    document.addEventListener("DOMContentLoaded", init);
})();
