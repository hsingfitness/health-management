(function () {
  "use strict";
  const API = "https://health-management-llck.onrender.com/api";
  const mount = document.getElementById("education-content");
  if (!mount) return;
  const slug = mount.dataset.educationSlug;
  const inFitness = /\/fitness\//.test(location.pathname);
  const root = inFitness ? "../" : "";
  const current = inFitness ? "fitness/" + location.pathname.split("/").pop() : "education.html";

  function goLogin() {
    location.replace(root + "login.html?redirect=" + encodeURIComponent(current));
  }
  function locked(message) {
    mount.innerHTML = '<section class="section-heading"><div class="container"><p class="eyebrow">VIP ACCESS</p><h1>Education Library</h1>' +
      '<p id="education-lock-message"></p><p>Education is reserved for verified VIP accounts.</p>' +
      '<a class="button button-primary" href="' + root + 'assessment_vip.html">View VIP Plan</a> ' +
      '<a class="button" href="' + root + 'index.html">Return Home</a></div></section>';
    const messageElement = mount.querySelector("#education-lock-message");
    if (messageElement) messageElement.textContent = message;
  }
  async function load() {
    const token = localStorage.getItem("hm_token");
    if (!token) { goLogin(); return; }
    try {
      const headers = { Authorization: "Bearer " + token };
      const accessResponse = await fetch(API + "/education/access", { headers });
      if (accessResponse.status === 401) { if (typeof clearSession === "function") clearSession(); goLogin(); return; }
      if (!accessResponse.ok) throw new Error("VIP access status could not be checked.");
      const access = await accessResponse.json();
      if (!access.active) { locked("A VIP plan is required to enter the Education Library."); return; }
      const response = await fetch(API + "/education/content/" + encodeURIComponent(slug), { headers });
      if (response.status === 401) { if (typeof clearSession === "function") clearSession(); goLogin(); return; }
      if (response.status === 403) { locked("Your account does not currently have VIP access."); return; }
      if (!response.ok) throw new Error("Course content could not be loaded.");
      const content = await response.json();
      if (window.I18N && content.translations) {
        Object.keys(content.translations).forEach(function (lang) {
          if (window.I18N[lang]) Object.assign(window.I18N[lang], content.translations[lang]);
        });
      }
      mount.innerHTML = content.html;
    } catch (error) {
      locked(error.message || "Education is temporarily unavailable. Please try again.");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
