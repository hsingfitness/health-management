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
    mount.innerHTML = '<section class="section-heading"><div class="container"><p class="eyebrow">MEMBERS ONLY</p><h1>Education Library</h1>' +
      '<p id="education-lock-message"></p><p>One active membership unlocks all five Education areas and the complete Fitness pathway.</p>' +
      '<a class="button button-primary" href="' + root + 'education-membership.html">View Education Membership</a> ' +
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
      if (!accessResponse.ok) throw new Error("Membership status could not be checked.");
      const access = await accessResponse.json();
      if (!access.active) { locked("An active Education membership is required to enter this library."); return; }
      const response = await fetch(API + "/education/content/" + encodeURIComponent(slug), { headers });
      if (response.status === 401) { if (typeof clearSession === "function") clearSession(); goLogin(); return; }
      if (response.status === 403) { locked("Your Education membership is not currently active."); return; }
      if (!response.ok) throw new Error("Course content could not be loaded.");
      const content = await response.json();
      const lang = window.HMLang && window.HMLang.get ? window.HMLang.get() : "en";
      if (window.I18N && window.I18N[lang] && content.translations && content.translations[lang]) {
        Object.assign(window.I18N[lang], content.translations[lang]);
      }
      mount.innerHTML = content.html;
    } catch (error) {
      locked(error.message || "Education is temporarily unavailable. Please try again.");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
