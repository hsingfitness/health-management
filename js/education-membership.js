(function () {
  "use strict";
  const API = "https://health-management-llck.onrender.com/api";
  const status = document.getElementById("education-membership-status");
  const checkout = document.getElementById("education-checkout");
  const portal = document.getElementById("education-portal");
  const enter = document.getElementById("education-enter");
  const login = document.getElementById("education-login-link");
  async function request(path, method, token) {
    const response = await fetch(API + path, { method: method || "GET", headers: token ? { Authorization: "Bearer " + token } : {} });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || "The request could not be completed.");
    return data;
  }
  async function init() {
    const token = localStorage.getItem("hm_token");
    if (!token) { status.textContent = "Please log in or create an account before subscribing."; login.hidden = false; checkout.hidden = true; return; }
    try {
      const access = await request("/education/access", "GET", token);
      if (access.active) {
        status.textContent = access.cancel_at_period_end ? "Your membership remains active until the current billing period ends." : "Your Education membership is active.";
        enter.hidden = false; portal.hidden = !access.portal_enabled; checkout.hidden = true;
      } else if (access.requires_review) {
        status.textContent = "Your membership is temporarily on hold for a payment review. Please contact support.";
        checkout.hidden = true;
        portal.hidden = !access.portal_enabled;
      } else if (access.portal_enabled && !access.checkout_enabled) {
        status.textContent = "Your existing subscription needs attention. Use Manage subscription to review billing or update your payment method.";
        checkout.hidden = true;
        portal.hidden = false;
      } else if (access.checkout_enabled) {
        status.textContent = "Stripe will show the subscription price and billing interval before you confirm payment.";
        checkout.disabled = false;
        portal.hidden = !access.portal_enabled;
      } else {
        status.textContent = "Membership checkout is being configured. Please check back soon.";
        checkout.disabled = true;
        portal.hidden = !access.portal_enabled;
      }
    } catch (error) { status.textContent = error.message; checkout.disabled = true; }
  }
  checkout.addEventListener("click", async function () {
    const token = localStorage.getItem("hm_token");
    if (!token) { location.href = "login.html?redirect=education-membership.html"; return; }
    checkout.disabled = true; status.textContent = "Connecting securely to Stripe…";
    try { const result = await request("/education/checkout", "POST", token); location.assign(result.checkout_url); }
    catch (error) { status.textContent = error.message; checkout.disabled = false; }
  });
  portal.addEventListener("click", async function () {
    const token = localStorage.getItem("hm_token"); if (!token) return;
    portal.disabled = true; status.textContent = "Opening subscription management…";
    try { const result = await request("/education/portal", "POST", token); location.assign(result.portal_url); }
    catch (error) { status.textContent = error.message; portal.disabled = false; }
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
