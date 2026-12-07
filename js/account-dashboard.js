(function () {
  "use strict";

  const EN = {
    "account.dashboard.loading": "Loading your account…",
    "account.dashboard.loaded": "Your account details are up to date.",
    "account.dashboard.partialError": "Some information could not be loaded. Please try refreshing.",
    "account.dashboard.sessionExpired": "Your session has expired. Please log in again.",
    "account.dashboard.planFree": "Free",
    "account.dashboard.planMember": "Member",
    "account.dashboard.planVip": "VIP",
    "account.dashboard.educationActive": "Active",
    "account.dashboard.educationCancel": "Active until the current billing period ends",
    "account.dashboard.educationReview": "Payment review required",
    "account.dashboard.educationPastDue": "Payment needs attention",
    "account.dashboard.educationInactive": "No active Education subscription",
    "account.dashboard.periodEnd": "Current period ends",
    "account.dashboard.ordersEmpty": "You do not have any orders yet.",
    "account.dashboard.ordersUnavailable": "Order history is temporarily unavailable.",
    "account.dashboard.order": "Order",
    "account.dashboard.items": "Items",
    "account.dashboard.payment": "Payment",
    "account.dashboard.delivery": "Delivery",
    "account.dashboard.tracking": "Track delivery",
    "account.dashboard.itemFallback": "Product",
    "account.dashboard.orderDate": "Placed",
    "account.dashboard.statusPaid": "Paid",
    "account.dashboard.statusPending": "Pending",
    "account.dashboard.statusCanceled": "Canceled",
    "account.dashboard.statusFailed": "Payment failed",
    "account.dashboard.statusRefunded": "Refunded",
    "account.dashboard.statusPreparing": "Preparing",
    "account.dashboard.statusShipped": "Shipped",
    "account.dashboard.statusDelivered": "Delivered"
  };

  const LANGUAGE_LOCALES = { en: "en-AU", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR" };
  let dashboardProfile = null;
  let dashboardEducation = null;
  let dashboardOrders = null;
  let ordersUnavailable = false;
  let lastLoadHadFailures = false;
  let dashboardHasLoaded = false;

  function t(key) {
    const language = window.HMLang && typeof window.HMLang.get === "function"
      ? window.HMLang.get()
      : "en";
    const dictionary = window.I18N && window.I18N[language] ? window.I18N[language] : {};
    return dictionary[key] || EN[key] || key;
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value == null || value === "" ? "—" : String(value);
  }

  function showMessage(message) {
    setText("account-load-status", message);
  }

  function makeApiError(message, statusCode) {
    const error = new Error(message || "The request could not be completed.");
    error.status = statusCode;
    return error;
  }

  async function getAccountData(path, token) {
    let response;
    try {
      response = await fetch(API_BASE + path, {
        method: "GET",
        cache: "no-store",
        credentials: "omit",
        headers: { Authorization: "Bearer " + token }
      });
    } catch (_) {
      throw makeApiError("The service could not be reached.");
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.detail === "string" ? data.detail : "The request could not be completed.";
      throw makeApiError(detail, response.status);
    }
    return data;
  }

  function planLabel(plan) {
    const normalized = String(plan || "free").toLowerCase();
    if (normalized === "vip") return t("account.dashboard.planVip");
    if (normalized === "member") return t("account.dashboard.planMember");
    return t("account.dashboard.planFree");
  }

  function renderProfile(profile) {
    setText("account-name", profile.name);
    setText("account-email", profile.email);
    setText("account-plan", planLabel(profile.plan));
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const language = window.HMLang && typeof window.HMLang.get === "function"
      ? window.HMLang.get()
      : "en";
    return new Intl.DateTimeFormat(LANGUAGE_LOCALES[language] || "en-AU", {
      year: "numeric",
      month: "short",
      day: "numeric"
    }).format(date);
  }

  function renderEducation(access) {
    const status = document.getElementById("account-education-status");
    const period = document.getElementById("account-education-period");
    const review = document.getElementById("account-education-review");
    if (!status || !period || !review) return;

    review.hidden = !access.requires_review;
    review.textContent = access.requires_review ? t("account.dashboard.educationReview") : "";

    let label = t("account.dashboard.educationInactive");
    if (access.requires_review) {
      label = t("account.dashboard.educationReview");
    } else if (access.active && access.cancel_at_period_end) {
      label = t("account.dashboard.educationCancel");
    } else if (access.active) {
      label = t("account.dashboard.educationActive");
    } else if (access.status === "past_due" || access.status === "unpaid") {
      label = t("account.dashboard.educationPastDue");
    }

    status.textContent = label;
    const endDate = formatDate(access.current_period_end);
    if (endDate) {
      period.hidden = false;
      period.textContent = t("account.dashboard.periodEnd") + ": " + endDate;
    } else {
      period.hidden = true;
      period.textContent = "";
    }
  }

  function safeTrackingUrl(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.username || url.password) return null;
      return url.href;
    } catch (_) {
      return null;
    }
  }

  function formatAmount(amount, currency) {
    const code = String(currency || "AUD").toUpperCase();
    try {
      return new Intl.NumberFormat("en-AU", { style: "currency", currency: code }).format(Number(amount));
    } catch (_) {
      return Number(amount).toFixed(2) + " " + code;
    }
  }

  function statusClass(value) {
    const status = String(value || "").toLowerCase();
    if (["failed", "cancelled", "canceled", "refunded"].includes(status)) return "account-dashboard__status-pill--failed";
    if (["pending", "processing", "requires_payment_method"].includes(status)) return "account-dashboard__status-pill--pending";
    return "";
  }

  function localizedStatus(value) {
    const normalized = String(value || "").toLowerCase();
    const keys = {
      paid: "account.dashboard.statusPaid",
      pending: "account.dashboard.statusPending",
      processing: "account.dashboard.statusPending",
      requires_payment_method: "account.dashboard.statusPending",
      canceled: "account.dashboard.statusCanceled",
      cancelled: "account.dashboard.statusCanceled",
      failed: "account.dashboard.statusFailed",
      refunded: "account.dashboard.statusRefunded",
      preparing: "account.dashboard.statusPreparing",
      shipped: "account.dashboard.statusShipped",
      delivered: "account.dashboard.statusDelivered"
    };
    return keys[normalized] ? t(keys[normalized]) : (normalized.replaceAll("_", " ") || "—");
  }

  function createStatusPill(label, value) {
    const pill = document.createElement("span");
    pill.className = "account-dashboard__status-pill " + statusClass(value);
    pill.textContent = label + ": " + localizedStatus(value);
    return pill;
  }

  function renderOrder(order) {
    const article = document.createElement("article");
    article.className = "account-dashboard__order";

    const main = document.createElement("div");
    main.className = "account-dashboard__order-main";

    const title = document.createElement("h3");
    const orderId = String(order.id || "");
    title.textContent = t("account.dashboard.order") + (orderId ? " #" + orderId.slice(-8) : "");
    main.appendChild(title);

    const dateText = formatDate(order.created_at);
    if (dateText) {
      const date = document.createElement("p");
      date.className = "account-dashboard__order-meta";
      date.textContent = t("account.dashboard.orderDate") + ": " + dateText;
      main.appendChild(date);
    }

    const items = Array.isArray(order.items) ? order.items : [];
    if (items.length) {
      const itemNames = items.slice(0, 3).map(function (item) {
        const name = item && (item.name || item.product_name || item.title);
        const quantity = Number(item && (item.quantity || item.qty)) || 1;
        return String(name || t("account.dashboard.itemFallback")) + (quantity > 1 ? " × " + quantity : "");
      });
      const itemLine = document.createElement("p");
      itemLine.className = "account-dashboard__order-items";
      itemLine.textContent = t("account.dashboard.items") + ": " + itemNames.join(", ") + (items.length > 3 ? " +" + (items.length - 3) : "");
      main.appendChild(itemLine);
    }

    const statuses = document.createElement("div");
    statuses.className = "account-dashboard__order-statuses";
    statuses.append(
      createStatusPill(t("account.dashboard.payment"), order.status),
      createStatusPill(t("account.dashboard.delivery"), order.delivery_status)
    );
    main.appendChild(statuses);

    const trackingUrl = safeTrackingUrl(order.tracking_url);
    if (trackingUrl) {
      const tracking = document.createElement("a");
      tracking.className = "account-dashboard__tracking";
      tracking.href = trackingUrl;
      tracking.target = "_blank";
      tracking.rel = "noopener noreferrer";
      tracking.textContent = t("account.dashboard.tracking");
      main.appendChild(tracking);
    }

    const total = document.createElement("p");
    total.className = "account-dashboard__order-total";
    total.textContent = formatAmount(order.amount_total, order.currency);
    article.append(main, total);
    return article;
  }

  function renderOrders(orders) {
    const list = document.getElementById("account-order-list");
    if (!list) return;
    list.replaceChildren();
    list.setAttribute("aria-busy", "false");

    if (!Array.isArray(orders) || orders.length === 0) {
      const empty = document.createElement("p");
      empty.className = "account-dashboard__muted";
      empty.textContent = t("account.dashboard.ordersEmpty");
      list.appendChild(empty);
      return;
    }

    orders.forEach(function (order) {
      list.appendChild(renderOrder(order));
    });
  }

  function renderOrdersError() {
    const list = document.getElementById("account-order-list");
    if (!list) return;
    list.replaceChildren();
    list.setAttribute("aria-busy", "false");
    const message = document.createElement("p");
    message.className = "account-dashboard__muted";
    message.textContent = t("account.dashboard.ordersUnavailable");
    list.appendChild(message);
  }

  function renderCurrentLanguage() {
    if (!dashboardHasLoaded) return;
    if (dashboardProfile) renderProfile(dashboardProfile);
    else {
      setText("account-name", "—");
      setText("account-email", "—");
      setText("account-plan", "—");
    }
    if (dashboardEducation) renderEducation(dashboardEducation);
    else {
      setText("account-education-status", "—");
      const period = document.getElementById("account-education-period");
      const review = document.getElementById("account-education-review");
      if (period) period.hidden = true;
      if (review) review.hidden = true;
    }
    if (ordersUnavailable) renderOrdersError();
    else if (dashboardOrders) renderOrders(dashboardOrders);
    showMessage(lastLoadHadFailures ? t("account.dashboard.partialError") : t("account.dashboard.loaded"));
  }

  async function loadDashboard() {
    const token = getToken();
    if (!token) {
      window.location.replace("login.html?redirect=" + encodeURIComponent("account.html"));
      return;
    }

    const refresh = document.getElementById("account-refresh");
    const orderList = document.getElementById("account-order-list");
    if (refresh) refresh.disabled = true;
    if (orderList) orderList.setAttribute("aria-busy", "true");
    showMessage(t("account.dashboard.loading"));

    const results = await Promise.allSettled([
      getAccountData("/auth/me", token),
      getAccountData("/education/access", token),
      getAccountData("/payments/orders", token)
    ]);

    const sessionExpired = results.some(function (result) {
      return result.status === "rejected" && result.reason && result.reason.status === 401;
    });
    if (sessionExpired) {
      clearSession();
      showMessage(t("account.dashboard.sessionExpired"));
      window.location.replace("login.html?redirect=" + encodeURIComponent("account.html"));
      return;
    }

    dashboardProfile = results[0].status === "fulfilled" ? results[0].value : null;
    dashboardEducation = results[1].status === "fulfilled" ? results[1].value : null;
    dashboardOrders = results[2].status === "fulfilled" ? results[2].value : null;
    ordersUnavailable = results[2].status !== "fulfilled";
    lastLoadHadFailures = results.some(function (result) { return result.status !== "fulfilled"; });
    dashboardHasLoaded = true;
    renderCurrentLanguage();
    if (refresh) refresh.disabled = false;
  }

  function init() {
    const refresh = document.getElementById("account-refresh");
    if (refresh) refresh.addEventListener("click", loadDashboard);
    document.addEventListener("hm:languagechange", renderCurrentLanguage);
    loadDashboard();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
