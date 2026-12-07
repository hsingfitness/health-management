(function () {
  "use strict";
  const API = "https://health-management-llck.onrender.com/api";
  const status = document.getElementById("education-membership-status");
  const portal = document.getElementById("education-portal");
  const enter = document.getElementById("education-enter");
  const upgrade = document.getElementById("education-upgrade");
  const login = document.getElementById("education-login-link");

  async function request(path, method, token) {
    const response = await fetch(API + path, {
      method: method || "GET",
      headers: token ? { Authorization: "Bearer " + token } : {}
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || "The request could not be completed.");
    return data;
  }

  async function init() {
    const token = localStorage.getItem("hm_token");
    if (!token) {
      status.textContent = "Please log in to check your VIP access.";
      login.hidden = false;
      upgrade.hidden = true;
      return;
    }

    try {
      const access = await request("/education/access", "GET", token);
      if (access.active && access.plan === "vip") {
        status.textContent = "Your VIP plan is active. You can enter the complete Education Library.";
        enter.hidden = false;
        upgrade.hidden = true;
      } else {
        status.textContent = "A verified VIP plan is required to enter the Education Library.";
        upgrade.hidden = false;
        enter.hidden = true;
        if (access.portal_enabled) {
          status.textContent += " Your previous Education subscription can still be managed separately.";
        }
      }
      portal.hidden = !access.portal_enabled;
    } catch (error) {
      status.textContent = error.message;
      upgrade.hidden = true;
      portal.hidden = true;
      enter.hidden = true;
    }
  }

  portal.addEventListener("click", async function () {
    const token = localStorage.getItem("hm_token");
    if (!token) return;
    portal.disabled = true;
    status.textContent = "Opening subscription management…";
    try {
      const result = await request("/education/portal", "POST", token);
      location.assign(result.portal_url);
    } catch (error) {
      status.textContent = error.message;
      portal.disabled = false;
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
