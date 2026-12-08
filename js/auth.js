/* =========================================================
   Health Management — Client-side Auth
   Talks to the FastAPI backend (deployed separately on Render).
   Update API_BASE once the backend is live.
========================================================= */

const API_BASE = "https://health-management-llck.onrender.com/api";

const AUTH_TOKEN_KEY = "hm_token";
const AUTH_USER_KEY = "hm_user";

/* ---------- session storage helpers ---------- */

function saveSession(token, user) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

function getToken() {
    return localStorage.getItem(AUTH_TOKEN_KEY);
}

function getUser() {
    try {
        return JSON.parse(localStorage.getItem(AUTH_USER_KEY));
    } catch (e) {
        return null;
    }
}

function clearSession() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
}

function isLoggedIn() {
    return Boolean(getToken());
}

/* ---------- page protection (gate fitness pages behind login) ---------- */

function requireAuth() {
    if (isLoggedIn()) return;

    const path = window.location.pathname;
    const inSubfolder = path.includes("/fitness/");
    const currentFile = path.substring(path.lastIndexOf("/") + 1);
    const redirectValue = inSubfolder ? `fitness/${currentFile}` : currentFile;
    const loginUrl = inSubfolder ? "../login.html" : "login.html";

    window.location.href = `${loginUrl}?redirect=${encodeURIComponent(redirectValue)}`;
}

/* ---------- API calls ---------- */

async function apiRequest(path, options = {}) {
    let response;

    try {
        response = await fetch(API_BASE + path, {
            headers: { "Content-Type": "application/json" },
            ...options
        });
    } catch (networkError) {
        throw new Error(
            "Can't reach the server right now. The backend may not be deployed yet — please try again later."
        );
    }

    let data = null;
    try {
        data = await response.json();
    } catch (e) {
        /* no JSON body */
    }

    if (!response.ok) {
        throw new Error(formatErrorDetail(data && data.detail));
    }

    return data;
}

/* Turns a FastAPI error `detail` into a readable string. It's usually a
   plain string, but on 422 validation errors FastAPI sends an array of
   {loc, msg, type} objects instead — which, un-handled, stringifies to
   "[object Object],[object Object]" if just thrown directly. */
function formatErrorDetail(detail) {
    const fallback = "Can't reach the server right now. The backend may not be deployed yet — please try again later.";

    if (!detail) return fallback;
    if (typeof detail === "string") return detail;

    if (Array.isArray(detail)) {
        const messages = detail
            .map((item) => {
                if (typeof item === "string") return item;
                if (item && typeof item === "object") {
                    const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : null;
                    return field ? `${field}: ${item.msg}` : item.msg;
                }
                return null;
            })
            .filter(Boolean);

        return messages.length ? messages.join("; ") : fallback;
    }

    return fallback;
}

async function signup({ name, email, password }) {
    const data = await apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password })
    });
    saveSession(data.access_token, data.user);
    return data;
}

async function login({ email, password }) {
    const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
    });
    saveSession(data.access_token, data.user);
    return data;
}

function logout() {
    clearSession();
    window.location.href = "index.html";
}

/* ---------- form wiring ---------- */

function showFormError(formEl, message) {
    let box = formEl.querySelector(".form-error");
    if (!box) {
        box = document.createElement("p");
        box.className = "form-error";
        formEl.prepend(box);
    }
    box.textContent = message;
    box.hidden = false;
}

function clearFormError(formEl) {
    const box = formEl.querySelector(".form-error");
    if (box) box.hidden = true;
}

/* Only allow post-login destinations inside this GitHub Pages project. */
function safePostLoginRedirect(value) {
    if (typeof value !== "string" || !value.trim()) return "index.html";

    const currentUrl = new URL(window.location.href);
    const siteRoot = currentUrl.pathname.replace(/[^/]*$/, "");
    let target;
    try {
        target = new URL(value, currentUrl);
    } catch (_) {
        return "index.html";
    }

    if (
        target.origin !== currentUrl.origin ||
        target.username ||
        target.password ||
        !target.pathname.startsWith(siteRoot)
    ) {
        return "index.html";
    }

    return target.pathname + target.search + target.hash;
}

function setSubmitting(formEl, isSubmitting) {
    const btn = formEl.querySelector("button[type=submit]");
    if (!btn) return;
    btn.disabled = isSubmitting;
    btn.textContent = isSubmitting ? "Please wait…" : btn.dataset.label || btn.textContent;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
}

function initLoginForm() {
    const form = document.getElementById("login-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearFormError(form);
        setSubmitting(form, true);

        const email = form.email.value.trim();
        const password = form.password.value;

        try {
            await login({ email, password });
            const params = new URLSearchParams(window.location.search);
            window.location.href = safePostLoginRedirect(params.get("redirect"));
        } catch (err) {
            showFormError(form, err.message);
        } finally {
            setSubmitting(form, false);
        }
    });
}

function initSignupForm() {
    const form = document.getElementById("signup-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearFormError(form);

        const name = form.name.value.trim();
        const email = form.email.value.trim();
        const password = form.password.value;
        const confirm = form.confirm.value;

        if (password !== confirm) {
            showFormError(form, "Passwords don't match.");
            return;
        }

        if (password.length < 8) {
            showFormError(form, "Password must be at least 8 characters.");
            return;
        }

        setSubmitting(form, true);

        try {
            await signup({ name, email, password });
            window.location.href = "index.html";
        } catch (err) {
            showFormError(form, err.message);
        } finally {
            setSubmitting(form, false);
        }
    });
}

/* ---------- nav swap (Log In button <-> account menu) ---------- */

function rootPath(path) {
    return /\/(fitness|legal)\//.test(window.location.pathname) ? "../" + path : path;
}

function renderNavAuth() {
    const slot = document.getElementById("nav-auth-slot");
    if (!slot) return;

    // User-controlled account fields must always be rendered as text, never HTML.
    slot.replaceChildren();

    if (!isLoggedIn()) {
        const loginLink = document.createElement("a");
        loginLink.href = rootPath("login.html");
        loginLink.className = "btn-login";
        loginLink.textContent = "Log In";
        slot.appendChild(loginLink);
        return;
    }

    const user = getUser() || {};
    const displayName = String(user.name || "Account");
    const initial = String(user.name || user.email || "?").charAt(0).toUpperCase();
    const isAdmin = user.role === "super_admin" || user.role === "operator";

    const accountMenu = document.createElement("div");
    accountMenu.className = "account-menu";

    const accountButton = document.createElement("button");
    accountButton.type = "button";
    accountButton.className = "btn-account";

    const avatar = document.createElement("span");
    avatar.className = "btn-account__avatar";
    avatar.textContent = initial;

    const name = document.createElement("span");
    name.className = "btn-account__name";
    name.textContent = displayName;

    accountButton.append(avatar, name);

    const dropdown = document.createElement("div");
    dropdown.className = "account-menu__dropdown";

    function addMenuLink(label, target) {
        const link = document.createElement("a");
        link.href = rootPath(target);
        link.textContent = label;
        dropdown.appendChild(link);
    }

    addMenuLink("My Account", "account.html");
    addMenuLink("Health Assessment", "assessment.html");
    addMenuLink("My Orders", "account.html#orders");
    addMenuLink("My Purchases", "my-learning.html");
    if (isAdmin) addMenuLink("Admin Dashboard", "admin.html");
    if (user.role === "super_admin" || (user.permissions || {}).manage_products) addMenuLink("Digital Product Manager", "healthy-kids-admin.html");

    const logoutButton = document.createElement("button");
    logoutButton.type = "button";
    logoutButton.id = "logout-btn";
    logoutButton.textContent = "Log Out";
    logoutButton.addEventListener("click", logout);

    dropdown.appendChild(logoutButton);
    accountMenu.append(accountButton, dropdown);
    slot.appendChild(accountMenu);
}

document.addEventListener("DOMContentLoaded", () => {
    renderNavAuth();
    initLoginForm();
    initSignupForm();
});
