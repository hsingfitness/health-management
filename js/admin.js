/* =========================================================
   Health Management — Admin Dashboard
   Product management (super admin, or operators with the
   manage_products permission) + operator management (super
   admin only). Talks to the FastAPI backend via the same
   apiRequest()/getToken() helpers defined in js/auth.js.
========================================================= */

(function () {
    "use strict";

    function adminText(key, fallback) {
        const code = window.HMLang && window.HMLang.get ? window.HMLang.get() : "en";
        const dictionary = window.I18N && window.I18N[code] ? window.I18N[code] : {};
        return code !== "en" && dictionary[key] ? dictionary[key] : fallback;
    }

    function updateAdminRoleLine(user) {
        const line = document.getElementById("admin-role-line");
        if (!line || !user) return;
        const role = user.role === "super_admin" ? adminText("admin.role.super", "Super Admin") : adminText("admin.role.operator", "Operator");
        line.textContent = adminText("admin.role.signedIn", "Signed in as") + " " + user.name + " — " + role;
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

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str == null ? "" : String(str);
        return div.innerHTML;
    }

    function money(n) {
        return "$" + Number(n).toFixed(2);
    }

    const LANGUAGES = [
        { code: "en", label: "EN" },
        { code: "zh", label: "中文" },
        { code: "ja", label: "日本語" },
        { code: "ko", label: "한국어" }
    ];

    function displayName(product) {
        return (product.name_i18n && (product.name_i18n.en || Object.values(product.name_i18n)[0])) || "(untitled)";
    }

    function displayDescription(product) {
        return (product.description_i18n && (product.description_i18n.en || Object.values(product.description_i18n)[0])) || "";
    }

    function languageBadges(product) {
        const present = LANGUAGES.filter((l) => product.name_i18n && product.name_i18n[l.code]);
        return present.map((l) => `<span class="admin-lang-badge">${l.label}</span>`).join("");
    }

    async function initSecurityStatus() {
        const notice = document.getElementById("security-config-warning");
        if (!notice) return;

        try {
            const status = await authedRequest("/status");
            if (status.rate_limit_configured !== true) {
                notice.textContent = "Security configuration warning: shared rate limiting is not connected. Per-process request limits are active, but counters are not shared across API instances and reset when an instance restarts. Connect a Render Key Value store using RATE_LIMIT_REDIS_URL before public launch.";
                notice.hidden = false;
            }
        } catch (_) {
            notice.textContent = "Security configuration could not be verified. Check the backend connection and integration status before public launch.";
            notice.hidden = false;
        }
    }

    const operationsStatus = {
        api: null,
        stripe: null,
        stripeWebhook: null,
        digitalStorage: null,
        email: null,
        rateLimit: null
    };
    let operationsEnvironment = null;
    let operationsRefreshInProgress = false;
    let operationsLastCheck = null;

    function renderOperationsFreshness() {
        const updated = document.getElementById("ops-services-updated");
        if (!updated) return;
        if (operationsRefreshInProgress) {
            updated.textContent = adminText("admin.operations.servicesLoading", "Checking service configuration…");
            return;
        }
        if (!operationsLastCheck) return;
        updated.textContent = adminText(operationsLastCheck.messageKey, operationsLastCheck.fallback) + " " +
            adminText("admin.operations.lastChecked", "Last checked:") + " " + operationsLastCheck.checkedAt;
    }

    function renderOperationsStatusLabels() {
        const labels = {
            true: adminText("admin.operations.configured", "Configured"),
            false: adminText("admin.operations.notConfigured", "Not configured"),
            null: adminText("admin.operations.unavailable", "Unavailable")
        };
        const elements = {
            api: "ops-api-status",
            stripe: "ops-stripe-status",
            stripeWebhook: "ops-stripe-webhook-status",
            digitalStorage: "ops-digital-storage-status",
            email: "ops-email-status",
            rateLimit: "ops-rate-limit-status"
        };
        Object.keys(elements).forEach((key) => {
            const element = document.getElementById(elements[key]);
            if (!element) return;
            const state = operationsStatus[key];
            element.textContent = labels[String(state)];
            element.dataset.state = state === null ? "unknown" : (state ? "ready" : "missing");
        });

        const environmentElement = document.getElementById("ops-app-environment");
        if (environmentElement) {
            if (!operationsEnvironment) {
                environmentElement.textContent = adminText("admin.operations.unavailable", "Unavailable");
                environmentElement.dataset.state = "unknown";
            } else if (operationsEnvironment === "production") {
                environmentElement.textContent = adminText("admin.operations.productionMode", "Production");
                environmentElement.dataset.state = "ready";
            } else {
                environmentElement.textContent = adminText("admin.operations.nonProductionMode", "Non-production");
                environmentElement.dataset.state = "missing";
            }
        }
    }

    async function initOperationsOverview() {
        if (operationsRefreshInProgress) return;
        operationsRefreshInProgress = true;
        const updated = document.getElementById("ops-services-updated");
        const refreshButton = document.getElementById("ops-services-refresh-btn");
        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.setAttribute("aria-busy", "true");
        }
        if (updated) updated.textContent = adminText("admin.operations.servicesLoading", "Checking service configuration…");
        try {
            const results = await Promise.allSettled([
                authedRequest("/health"),
                authedRequest("/status")
            ]);
            const health = results[0].status === "fulfilled" ? results[0].value : null;
            const config = results[1].status === "fulfilled" ? results[1].value : null;

            operationsEnvironment = config && typeof config.app_environment === "string"
                ? config.app_environment.trim().toLowerCase()
                : null;
            operationsStatus.api = health && health.status === "ok" && health.database === "connected" ? true : null;
            operationsStatus.stripe = config ? config.stripe_configured === true : null;
            operationsStatus.stripeWebhook = config ? config.stripe_webhook_configured === true : null;
            operationsStatus.digitalStorage = config ? config.private_digital_storage_configured === true : null;
            operationsStatus.email = config ? config.gmail_configured === true : null;
            operationsStatus.rateLimit = config ? config.rate_limit_configured === true : null;
            renderOperationsStatusLabels();

            const complete = results.every((result) => result.status === "fulfilled");
            operationsLastCheck = {
                messageKey: complete ? "admin.operations.servicesUpdated" : "admin.operations.servicesPartial",
                fallback: complete ? "Configuration status checked." : "Some service checks could not be completed.",
                checkedAt: new Date().toLocaleTimeString()
            };
            renderOperationsFreshness();
        } catch (_) {
            Object.keys(operationsStatus).forEach((key) => { operationsStatus[key] = null; });
            renderOperationsStatusLabels();
            operationsLastCheck = {
                messageKey: "admin.operations.servicesError",
                fallback: "Service configuration could not be checked.",
                checkedAt: new Date().toLocaleTimeString()
            };
            renderOperationsFreshness();
        } finally {
            operationsRefreshInProgress = false;
            if (refreshButton) {
                refreshButton.disabled = false;
                refreshButton.removeAttribute("aria-busy");
            }
            renderOperationsFreshness();
        }
    }

    document.addEventListener("hm:languagechange", () => {
        renderOperationsStatusLabels();
        renderOperationsFreshness();
    });

    function renderOperationsOrderSummary(orders) {
        const counts = {
            total: orders.length,
            pending: orders.filter((order) => order.status === "pending").length,
            paid: orders.filter((order) => order.status === "paid").length,
            awaiting: orders.filter((order) => order.status === "paid" && (order.delivery_status || "pending") === "pending").length,
            shipped: orders.filter((order) => order.delivery_status === "shipped").length,
            delivered: orders.filter((order) => order.delivery_status === "delivered").length
        };
        const fields = {
            total: "ops-order-total",
            pending: "ops-order-pending",
            paid: "ops-order-paid",
            awaiting: "ops-order-awaiting",
            shipped: "ops-order-shipped",
            delivered: "ops-order-delivered"
        };
        Object.keys(fields).forEach((key) => {
            const element = document.getElementById(fields[key]);
            if (element) element.textContent = String(counts[key]);
        });
        const status = document.getElementById("ops-order-status");
        if (status) status.textContent = adminText("admin.operations.ordersUpdated", "Order summary updated.");
    }

    /* ---------- gate + init ---------- */

    async function init() {
        if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
            window.location.href = "login.html?redirect=admin.html";
            return;
        }

        let me;
        try {
            me = await authedRequest("/auth/me");
        } catch (err) {
            window.location.href = "login.html?redirect=admin.html";
            return;
        }

        const isSuperAdmin = me.role === "super_admin";
        const isOperator = me.role === "operator";

        if (!isSuperAdmin && !isOperator) {
            document.getElementById("admin-denied").hidden = false;
            return;
        }

        document.getElementById("admin-content").hidden = false;
        window.__hmAdminUser = me;
        updateAdminRoleLine(me);
        document.addEventListener("hm:languagechange", () => updateAdminRoleLine(me));

        if (isSuperAdmin) document.getElementById("operations-tab-btn").hidden = false;
        initTabs();

        if (isSuperAdmin) {
            const operationsRefreshButton = document.getElementById("ops-services-refresh-btn");
            if (operationsRefreshButton) operationsRefreshButton.addEventListener("click", initOperationsOverview);
            await Promise.all([initSecurityStatus(), initOperationsOverview()]);
            document.getElementById("operators-tab-btn").hidden = false;
            document.getElementById("local-health-intake").hidden = false;
            initOperators(me);
            initLocalHealthReceiver();
        }

        await initCategories();
        await initProducts(me);
        await initSuppliers(me);
        initOrders();
        if (isSuperAdmin) initPurchaseOrders();
    }

    let localHealthSocket = null;
    let localHealthReconnectTimer = null;
    // Directory permission stays in this tab's memory; no patient data or
    // filesystem handle is persisted in browser storage.
    let localHealthBackupDirectory = null;

    function initLocalHealthReceiver() {
        const status = document.getElementById("local-health-receiver-status");
        const inbox = document.getElementById("local-health-inbox");
        const backupStatus = document.getElementById("local-health-backup-status");
        const backupButton = document.getElementById("local-health-backup-folder");
        if (backupButton) {
            if (typeof window.showDirectoryPicker !== "function") {
                backupButton.disabled = true;
                backupStatus.textContent = "Automatic folder backup is not supported in this browser. Use the manual two-copy save procedure.";
            } else {
                backupButton.addEventListener("click", async () => {
                    try {
                        localHealthBackupDirectory = await window.showDirectoryPicker({ mode: "readwrite" });
                        backupStatus.textContent = "Backup folder selected for this browser session.";
                    } catch (err) {
                        if (err.name !== "AbortError") backupStatus.textContent = "Backup folder not selected. " + (err.message || "");
                    }
                });
            }
        }
        const connect = () => {
            if (!getToken()) return;
            const wsBase = API_BASE.replace(/^http:/, "ws:").replace(/^https:/, "wss:");
            const socket = new WebSocket(wsBase + "/reports/local-receiver", "health-intake");
            localHealthSocket = socket;
            socket.addEventListener("open", () => {
                socket.send(JSON.stringify({ token: getToken() }));
                status.textContent = "Authenticating…";
            });
            socket.addEventListener("message", (event) => {
                let message;
                try { message = JSON.parse(event.data); } catch (_) { return; }
                if (message.type === "receiver_connected") {
                    status.textContent = "Connected — ready to receive";
                    status.style.color = "#16834a";
                } else if (message.type === "health_submission") {
                    renderLocalHealthSubmission(message, inbox, socket);
                } else if (message.type === "ack_received") {
                    const acknowledgedCard = Array.from(inbox.querySelectorAll("[data-submission-id]"))
                        .find((item) => item.dataset.submissionId === message.submission_id);
                    if (acknowledgedCard && typeof acknowledgedCard.confirmServerAck === "function") {
                        acknowledgedCard.confirmServerAck();
                    }
                }
            });
            socket.addEventListener("close", () => {
                status.textContent = "Disconnected — submissions cannot be received";
                status.style.color = "#b45309";
                if (localHealthSocket === socket) {
                    localHealthSocket = null;
                    clearTimeout(localHealthReconnectTimer);
                    localHealthReconnectTimer = setTimeout(connect, 5000);
                }
            });
            socket.addEventListener("error", () => {
                status.textContent = "Connection error — reconnecting";
            });
        };
        connect();
        const emailStatus = document.getElementById("local-health-email-status");
        const emailCopy = document.getElementById("local-health-email-copy");
        if (emailStatus) {
            authedRequest("/reports/intake-email-status")
                .then((result) => {
                    if (result.configured) {
                        emailStatus.textContent = "Encrypted copies will be sent to " + result.recipient + ".";
                    } else {
                        emailStatus.textContent = "Email forwarding is not configured yet. Local encrypted downloads remain available.";
                        if (emailCopy) emailCopy.checked = false;
                    }
                })
                .catch(() => {
                    emailStatus.textContent = "Email forwarding status could not be checked. Local encrypted downloads remain available.";
                    if (emailCopy) emailCopy.checked = false;
                });
        }
    }

    function renderLocalHealthSubmission(message, inbox, socket) {
        const empty = inbox.querySelector(".admin-muted");
        if (empty) empty.remove();

        const card = document.createElement("div");
        card.className = "admin-form";
        card.dataset.submissionId = message.submission_id;
        const heading = document.createElement("p");
        heading.textContent = "New submission received: " + new Date(message.received_at).toLocaleString() + " (" + message.tier + ")";
        const save = document.createElement("button");
        save.type = "button";
        save.className = "button button-primary";
        save.textContent = "Encrypt and save submission";

        // Health answers exist only in this page's memory while the operator
        // handles the submission. Never put them in localStorage/sessionStorage.
        const TEMPORARY_INTAKE_TTL_MS = 120000;
        let encryptedFile = null;
        let emailSent = false;
        let fileSaved = false;
        let awaitingManualSaveConfirmation = false;
        let processing = false;

        const expiryTimer = setTimeout(() => {
            message.data = null;
            encryptedFile = null;
            save.disabled = true;
            save.textContent = "Temporary submission expired — no receipt was confirmed";
            setTimeout(() => card.remove(), 5000);
        }, TEMPORARY_INTAKE_TTL_MS);

        card.confirmServerAck = () => {
            clearTimeout(expiryTimer);
            message.data = null;
            encryptedFile = null;
            save.disabled = true;
            save.textContent = "Server confirmed receipt";
        };

        function confirmSavedReceipt() {
            if (socket.readyState !== WebSocket.OPEN) {
                throw new Error("The secure receiver connection is offline. The file may be saved, but receipt has not been confirmed.");
            }
            socket.send(JSON.stringify({
                type: "ack",
                submission_id: message.submission_id,
                receipt: "saved"
            }));
            save.disabled = false;
            save.textContent = "Encrypted copies saved — waiting for server confirmation (tap to retry)";
        }

        save.addEventListener("click", async () => {
            if (processing || save.disabled) return;

            if (awaitingManualSaveConfirmation) {
                try {
                    // Browsers without the File System Access API cannot tell
                    // whether a download reached durable storage. Ask the
                    // operator to confirm manually instead of claiming success.
                    fileSaved = true;
                    confirmSavedReceipt();
                } catch (err) {
                    fileSaved = false;
                    alert(err.message || "The receipt could not be confirmed.");
                }
                return;
            }

            if (fileSaved) {
                try {
                    confirmSavedReceipt();
                } catch (err) {
                    alert(err.message || "The receipt could not be confirmed.");
                }
                return;
            }

            processing = true;
            save.disabled = true;
            save.textContent = encryptedFile ? "Preparing secure file…" : "Encrypting…";

            try {
                if (!encryptedFile) {
                    const passphrase = document.getElementById("local-health-passphrase").value;
                    if (passphrase.length < 16) {
                        throw new Error("Enter a unique passphrase of at least 16 characters before saving.");
                    }
                    if (!window.crypto || !window.crypto.subtle) {
                        throw new Error("This browser does not support secure local file encryption.");
                    }

                    const file = {
                        submission_id: message.submission_id,
                        received_at: message.received_at,
                        tier: message.tier,
                        data: message.data
                    };
                    const encoder = new TextEncoder();
                    const salt = crypto.getRandomValues(new Uint8Array(16));
                    const iv = crypto.getRandomValues(new Uint8Array(12));
                    const material = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
                    const key = await crypto.subtle.deriveKey(
                        { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
                        material,
                        { name: "AES-GCM", length: 256 },
                        false,
                        ["encrypt"]
                    );
                    const ciphertext = await crypto.subtle.encrypt(
                        { name: "AES-GCM", iv },
                        key,
                        encoder.encode(JSON.stringify(file))
                    );
                    const toBase64 = (value) => {
                        const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : value;
                        let binary = "";
                        bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
                        return btoa(binary);
                    };
                    encryptedFile = {
                        format: "HM-ENCRYPTED-HEALTH-SUBMISSION",
                        version: 1,
                        cipher: "AES-256-GCM",
                        kdf: "PBKDF2-SHA256",
                        iterations: 310000,
                        salt: toBase64(salt),
                        iv: toBase64(iv),
                        ciphertext: toBase64(ciphertext)
                    };
                    // Drop the plaintext reference as soon as encryption completes.
                    message.data = null;
                    document.getElementById("local-health-passphrase").value = "";
                }

                const emailCopy = document.getElementById("local-health-email-copy");
                if (emailCopy && emailCopy.checked && !emailSent) {
                    save.textContent = "Sending encrypted email copy…";
                    await authedRequest("/reports/email-encrypted", {
                        method: "POST",
                        body: JSON.stringify({
                            submission_id: message.submission_id,
                            encrypted_file: encryptedFile
                        })
                    });
                    emailSent = true;
                }

                const serialized = JSON.stringify(encryptedFile, null, 2);
                if (typeof window.showSaveFilePicker === "function" && typeof window.showDirectoryPicker === "function") {
                    if (!localHealthBackupDirectory) {
                        throw new Error("Choose the automatic backup folder first. The submission will not be acknowledged until both encrypted copies are saved.");
                    }
                    const handle = await window.showSaveFilePicker({
                        suggestedName: "health-submission-" + message.submission_id + ".encrypted.json",
                        types: [{
                            description: "Encrypted health submission",
                            accept: { "application/json": [".json"] }
                        }]
                    });
                    const writable = await handle.createWritable();
                    await writable.write(serialized);
                    await writable.close();
                    const primaryVerification = await handle.getFile();
                    if (await primaryVerification.text() !== serialized) {
                        throw new Error("The primary encrypted file could not be verified after saving.");
                    }

                    const backupName = "backup-health-submission-" + message.submission_id + ".encrypted.json";
                    const backupHandle = await localHealthBackupDirectory.getFileHandle(backupName, { create: true });
                    const backupWritable = await backupHandle.createWritable();
                    await backupWritable.write(serialized);
                    await backupWritable.close();
                    const backupVerification = await backupHandle.getFile();
                    if (await backupVerification.text() !== serialized) {
                        throw new Error("The secondary encrypted backup could not be verified after saving.");
                    }

                    fileSaved = true;
                    save.textContent = "Primary and backup copies saved — confirming receipt…";
                    confirmSavedReceipt();
                } else {
                    const blob = new Blob([serialized], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "health-submission-" + message.submission_id + ".encrypted.json";
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 30000);
                    awaitingManualSaveConfirmation = true;
                    save.disabled = false;
                    save.textContent = "I saved both encrypted copies — confirm receipt";
                }
            } catch (err) {
                alert("The encrypted file was not confirmed as saved. " + (err.message || ""));
                save.disabled = false;
                save.textContent = fileSaved
                    ? "Retry receipt confirmation"
                    : (encryptedFile ? "Retry secure save" : "Try encrypted save again");
            } finally {
                processing = false;
            }
        });

        card.appendChild(heading);
        card.appendChild(save);
        inbox.prepend(card);
    }

    function initTabs() {
        const buttons = Array.from(document.querySelectorAll(".admin-tab"));
        function activate(btn, moveFocus) {
            if (!btn || btn.hidden) return;
            buttons.forEach((item) => {
                const active = item === btn;
                item.classList.toggle("is-active", active);
                item.setAttribute("aria-selected", active ? "true" : "false");
                item.tabIndex = active ? 0 : -1;
            });
            document.querySelectorAll(".admin-panel").forEach((panel) => { panel.hidden = true; });
            const panel = document.getElementById(btn.getAttribute("aria-controls") || ("tab-" + btn.dataset.tab));
            if (panel) panel.hidden = false;
            if (moveFocus) btn.focus();
        }
        buttons.forEach((btn) => {
            btn.addEventListener("click", () => activate(btn, false));
            btn.addEventListener("keydown", (event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const visible = buttons.filter((item) => !item.hidden);
                const current = visible.indexOf(btn);
                const next = event.key === "Home" ? 0 : event.key === "End" ? visible.length - 1
                    : (current + (event.key === "ArrowRight" ? 1 : -1) + visible.length) % visible.length;
                activate(visible[next], true);
            });
        });
        const initial = buttons.find((btn) => btn.classList.contains("is-active") && !btn.hidden) || buttons.find((btn) => !btn.hidden);
        if (initial) activate(initial, false);
    }

    /* ============================================================
       CATEGORIES
    ============================================================ */

    let editingCategoryId = null;
    let cachedCategories = [];

    async function initCategories() {
        try {
            await loadCategories();
            document.getElementById("categories-manager").hidden = false;
        } catch (err) {
            document.getElementById("categories-denied").hidden = false;
            return;
        }

        document.getElementById("category-form").addEventListener("submit", onCategoryFormSubmit);
        document.getElementById("category-cancel-edit").addEventListener("click", resetCategoryForm);
    }

    async function loadCategories() {
        // Categories are public (GET /api/categories), but we still route
        // through authedRequest here just so a 401/expired-token case is
        // treated the same way as the rest of the admin panel.
        const categories = await authedRequest("/categories");
        cachedCategories = categories;
        renderCategoriesTable(categories);
        populateProductCategoryDropdown(categories);
    }

    function populateProductCategoryDropdown(categories) {
        const select = document.getElementById("product-category");
        if (!select) return;
        const previousValue = select.value;
        select.innerHTML = categories
            .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`)
            .join("");
        if (previousValue && categories.some((c) => c.id === previousValue)) {
            select.value = previousValue;
        }
    }

    function renderCategoriesTable(categories) {
        const tbody = document.getElementById("categories-tbody");

        if (!categories.length) {
            tbody.innerHTML = '<tr><td colspan="4" class="admin-table__loading">No categories yet.</td></tr>';
            return;
        }

        tbody.innerHTML = categories
            .map(
                (c) => `
                <tr data-id="${escapeHtml(c.id)}">
                    <td>${escapeHtml(c.icon)} ${escapeHtml(c.name)}</td>
                    <td><span class="admin-muted">${escapeHtml(c.id)}</span></td>
                    <td>${c.sort_order}</td>
                    <td class="admin-table__actions">
                        <button type="button" class="button button-outline admin-edit-btn">Edit</button>
                        <button type="button" class="button admin-delete-btn admin-delete-btn--danger">Delete</button>
                    </td>
                </tr>`
            )
            .join("");

        tbody.querySelectorAll(".admin-edit-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = e.target.closest("tr").dataset.id;
                const category = cachedCategories.find((c) => c.id === id);
                if (category) fillCategoryForm(category);
            });
        });

        tbody.querySelectorAll(".admin-delete-btn").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
                const id = e.target.closest("tr").dataset.id;
                if (!confirm("Delete this category? This can't be undone.")) return;

                try {
                    await authedRequest("/admin/categories/" + encodeURIComponent(id), { method: "DELETE" });
                    await loadCategories();
                } catch (err) {
                    // Most common case: category still has products using it —
                    // the backend's error message already explains that clearly.
                    alert(err.message);
                }
            });
        });
    }

    function fillCategoryForm(category) {
        editingCategoryId = category.id;
        document.getElementById("category-form-title").textContent = "Edit Category";
        document.getElementById("category-submit-btn").textContent = "Save Changes";
        document.getElementById("category-cancel-edit").hidden = false;

        document.getElementById("category-id").value = category.id;
        document.getElementById("category-id").disabled = true;
        document.getElementById("category-name").value = category.name;
        document.getElementById("category-icon").value = category.icon;
        document.getElementById("category-sort-order").value = category.sort_order;

        document.getElementById("category-form").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function resetCategoryForm() {
        editingCategoryId = null;
        const form = document.getElementById("category-form");
        form.reset();
        document.getElementById("category-id").disabled = false;
        document.getElementById("category-form-title").textContent = "Add a Category";
        document.getElementById("category-submit-btn").textContent = "Add Category";
        document.getElementById("category-cancel-edit").hidden = true;
        clearFormError(form);
    }

    async function onCategoryFormSubmit(e) {
        e.preventDefault();
        const form = e.target;
        clearFormError(form);

        const sortOrderRaw = document.getElementById("category-sort-order").value;

        const payload = {
            name: document.getElementById("category-name").value.trim(),
            icon: document.getElementById("category-icon").value.trim() || "🏷",
            sort_order: sortOrderRaw === "" ? 0 : parseInt(sortOrderRaw, 10)
        };

        try {
            if (editingCategoryId) {
                await authedRequest("/admin/categories/" + encodeURIComponent(editingCategoryId), {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });
            } else {
                const id = document.getElementById("category-id").value.trim();
                if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
                    showFormError(form, "Category ID must be lowercase letters, numbers, and dashes only (e.g. fitness-gear).");
                    return;
                }
                await authedRequest("/admin/categories", {
                    method: "POST",
                    body: JSON.stringify(Object.assign({ id }, payload))
                });
            }

            resetCategoryForm();
            await loadCategories();
        } catch (err) {
            showFormError(form, err.message);
        }
    }

    /* ============================================================
       SUPPLIER CRM
    ============================================================ */

    let editingSupplierId = null;
    let cachedSuppliers = [];
    let cachedMarketplaceProducts = [];
    let supplierAdminUser = null;
    let pendingSupplierCsvText = null;

    async function initSuppliers(me) {
        supplierAdminUser = me;
        if (me.role !== "super_admin") {
            document.getElementById("supplier-product-form").hidden = true;
            document.getElementById("supplier-offer-form").hidden = true;
        } else {
            try {
                cachedMarketplaceProducts = await authedRequest("/admin/products");
                const mappingSelect = document.getElementById("supplier-product-marketplace");
                mappingSelect.innerHTML = '<option value="">Not mapped yet</option>' + cachedMarketplaceProducts.map((p) =>
                    '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + (p.is_active ? " (active)" : " (inactive)") + '</option>'
                ).join("");
            } catch (err) {
                document.getElementById("supplier-product-message").textContent = "Marketplace product mapping list could not be loaded.";
            }
        }
        try {
            await loadSuppliers();
            document.getElementById("suppliers-tab-btn").hidden = false;
            document.getElementById("suppliers-manager").hidden = false;
        } catch (err) {
            document.getElementById("suppliers-denied").hidden = false;
            return;
        }
        document.getElementById("supplier-form").addEventListener("submit", onSupplierFormSubmit);
        document.getElementById("supplier-cancel-edit").addEventListener("click", resetSupplierForm);
        document.getElementById("supplier-search-btn").addEventListener("click", loadSuppliers);
        document.getElementById("supplier-search").addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); loadSuppliers(); }
        });
        document.getElementById("supplier-csv-preview-btn").addEventListener("click", previewSupplierCsv);
        document.getElementById("supplier-csv-import-btn").addEventListener("click", confirmSupplierCsvImport);
        document.getElementById("catalogue-supplier-select").addEventListener("change", loadSupplierCatalogue);
        document.getElementById("catalogue-refresh-btn").addEventListener("click", loadSupplierCatalogue);
        document.getElementById("supplier-product-form").addEventListener("submit", onSupplierProductSubmit);
        document.getElementById("supplier-offer-form").addEventListener("submit", onSupplierOfferSubmit);
        document.getElementById("supplier-catalogue-csv-preview-btn").addEventListener("click", previewSupplierCatalogueCsv);
        document.getElementById("supplier-catalogue-csv-import-btn").addEventListener("click", importSupplierCatalogueCsv);
        populateSupplierCatalogueSelect();
        if (supplierAdminUser.role !== "super_admin") {
            document.getElementById("supplier-csv-import-btn").hidden = true;
        }
    }

    function populateSupplierCatalogueSelect() {
        const select = document.getElementById("catalogue-supplier-select");
        const current = select.value;
        select.innerHTML = '<option value="">Select a supplier</option>' +
            cachedSuppliers.map((s) => '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.company_name) + '</option>').join("");
        if (current && cachedSuppliers.some((s) => s.id === current)) select.value = current;
        else if (cachedSuppliers.length === 1) select.value = cachedSuppliers[0].id;
        if (select.value) loadSupplierCatalogue();
    }

    async function previewSupplierCatalogueCsv() {
        const supplierId = document.getElementById("catalogue-supplier-select").value;
        const file = document.getElementById("supplier-catalogue-csv-file").files?.[0];
        const message = document.getElementById("supplier-catalogue-csv-message");
        const preview = document.getElementById("supplier-catalogue-csv-preview");
        const importButton = document.getElementById("supplier-catalogue-csv-import-btn");
        pendingSupplierCatalogueCsvText = null;
        importButton.hidden = true;
        preview.hidden = true;
        if (!supplierId || !file) { message.textContent = "Select a supplier and choose a CSV file."; return; }
        if (file.size > 1000000) { message.textContent = "The CSV exceeds the 1 MB limit."; return; }
        try {
            const csvText = await file.text();
            const result = await authedRequest("/admin/supplier-catalogue/import/preview", {
                method: "POST", body: JSON.stringify({supplier_id:supplierId,csv_text:csvText})
            });
            pendingSupplierCatalogueCsvText = csvText;
            message.textContent = result.total_rows + " rows; " + result.ready_count + " ready; " +
                result.error_count + " errors; " + result.offer_count + " rows include draft wholesale terms.";
            preview.innerHTML = '<table class="admin-table"><thead><tr><th>Row</th><th>Product</th><th>SKU</th><th>Decision</th><th>Notes</th></tr></thead><tbody>' +
                result.rows.map((row) => '<tr><td>' + escapeHtml(row.row_number) + '</td><td>' + escapeHtml(row.product_name || "—") +
                '</td><td>' + escapeHtml(row.supplier_sku || "—") + '</td><td>' + (row.will_import ? "Ready" : "Skip") +
                '</td><td>' + escapeHtml([...(row.errors || []), ...(row.warnings || [])].join(" ")) + '</td></tr>').join("") +
                '</tbody></table>';
            preview.hidden = false;
            if (result.ready_count > 0 && supplierAdminUser.role === "super_admin") importButton.hidden = false;
        } catch (err) { message.textContent = "Preview failed: " + err.message; }
    }

    async function importSupplierCatalogueCsv() {
        const supplierId = document.getElementById("catalogue-supplier-select").value;
        const message = document.getElementById("supplier-catalogue-csv-message");
        const button = document.getElementById("supplier-catalogue-csv-import-btn");
        if (!pendingSupplierCatalogueCsvText || supplierAdminUser.role !== "super_admin") return;
        if (!confirm("Import valid product rows for this supplier? Wholesale prices and terms will be saved as unconfirmed offers.")) return;
        button.disabled = true;
        try {
            const result = await authedRequest("/admin/supplier-catalogue/import", {
                method: "POST", body: JSON.stringify({supplier_id:supplierId,csv_text:pendingSupplierCatalogueCsvText})
            });
            message.textContent = result.imported_products + " products and " + result.imported_offers +
                " unconfirmed offers imported; " + result.skipped_rows + " rows skipped.";
            pendingSupplierCatalogueCsvText = null;
            button.hidden = true;
            document.getElementById("supplier-catalogue-csv-file").value = "";
            await loadSupplierCatalogue();
        } catch (err) { message.textContent = "Import failed: " + err.message; }
        finally { button.disabled = false; }
    }

    async function loadSupplierCatalogue() {
        const supplierId = document.getElementById("catalogue-supplier-select").value;
        const tbody = document.getElementById("supplier-catalogue-tbody");
        const productSelect = document.getElementById("supplier-offer-product");
        if (!supplierId) {
            tbody.innerHTML = '<tr><td colspan="10">Select a supplier to view its catalogue.</td></tr>';
            productSelect.innerHTML = '<option value="">Select a product</option>';
            return;
        }
        try {
            const products = await authedRequest("/admin/supplier-catalogue/products?supplier_id=" + encodeURIComponent(supplierId) + "&limit=500");
            const offers = await authedRequest("/admin/supplier-catalogue/offers?limit=500");
            productSelect.innerHTML = '<option value="">Select a product</option>' +
                products.map((p) => '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) + '</option>').join("");
            if (!products.length) {
                tbody.innerHTML = '<tr><td colspan="10">No catalogue items recorded for this supplier yet.</td></tr>';
                return;
            }
            tbody.innerHTML = products.map((p) => {
                const offer = offers.find((o) => o.supplier_product_id === p.id);
                return '<tr><td>' + escapeHtml(p.supplier_sku || "—") + '</td><td>' + escapeHtml(p.name) +
                    '</td><td>' + escapeHtml([p.brand, p.pack_size].filter(Boolean).join(" / ") || "—") +
                    '</td><td>' + (offer && offer.wholesale_price != null ? escapeHtml(offer.currency + " " + offer.wholesale_price) : "Not recorded") +
                    '</td><td>' + (offer && offer.minimum_order_quantity != null ? escapeHtml(String(offer.minimum_order_quantity) + " " + (offer.order_unit || "")) : "Not recorded") +
                    '</td><td>' + escapeHtml(offer?.delivery_method || "Not recorded") +
                    '</td><td>' + escapeHtml(offer?.status || "No offer") + '</td><td>' +
                    (supplierAdminUser?.role === "super_admin"
                        ? '<input class="supplier-product-regulatory-id" aria-label="Regulatory identifier" data-product-id="' + escapeHtml(p.id) + '" maxlength="120" value="' + escapeHtml(p.regulatory_identifier || "") + '" placeholder="ARTG / other ID">'
                        : escapeHtml(p.regulatory_identifier || "Not recorded")) + '</td><td>' +
                    (supplierAdminUser?.role === "super_admin"
                        ? '<select class="supplier-product-mapping" aria-label="Marketplace product mapping" data-product-id="' + escapeHtml(p.id) + '">' +
                            '<option value="">Not mapped</option>' + cachedMarketplaceProducts.map((mp) =>
                                '<option value="' + escapeHtml(mp.id) + '"' + (p.marketplace_product_id === mp.id ? ' selected' : '') + '>' + escapeHtml(mp.name) + '</option>'
                            ).join("") + '</select> <button type="button" class="button button-outline supplier-product-mapping-save" data-product-id="' + escapeHtml(p.id) + '">Save</button>'
                        : escapeHtml(p.marketplace_product_id ? "Mapped" : "Not mapped")) + '</td><td>' +
                    (supplierAdminUser?.role === "super_admin"
                        ? '<select class="supplier-product-review" aria-label="Product review status" data-product-id="' + escapeHtml(p.id) + '">' +
                            ["not_assessed", "evidence_requested", "partially_checked", "verified_for_scope", "not_applicable"].map((status) =>
                                '<option value="' + status + '"' + (p.regulatory_status === status ? ' selected' : '') + '>' + status.replaceAll("_", " ") + '</option>'
                            ).join("") + '</select>'
                        : escapeHtml(p.regulatory_status || "not assessed")) + '</td></tr>';
            }).join("");
            tbody.querySelectorAll(".supplier-product-mapping-save").forEach((button) => {
                button.addEventListener("click", async () => {
                    const productId = button.dataset.productId;
                    const select = tbody.querySelector('.supplier-product-mapping[data-product-id="' + CSS.escape(productId) + '"]');
                    const review = tbody.querySelector('.supplier-product-review[data-product-id="' + CSS.escape(productId) + '"]');
                    const regulatoryId = tbody.querySelector('.supplier-product-regulatory-id[data-product-id="' + CSS.escape(productId) + '"]');
                    try {
                        await authedRequest("/admin/supplier-catalogue/products/" + encodeURIComponent(productId) + "/mapping", {
                            method: "PATCH", body: JSON.stringify({
                                marketplace_product_id: select.value || null,
                                regulatory_identifier: regulatoryId.value.trim() || null,
                                regulatory_status: review.value
                            })
                        });
                        button.textContent = "Saved";
                        await loadSupplierCatalogue();
                    } catch (err) { alert(err.message); }
                });
            });
        } catch (err) {
            tbody.innerHTML = '<tr><td colspan="10">Could not load catalogue: ' + escapeHtml(err.message) + '</td></tr>';
        }
    }

    async function onSupplierProductSubmit(e) {
        e.preventDefault();
        const supplierId = document.getElementById("catalogue-supplier-select").value;
        const message = document.getElementById("supplier-product-message");
        const name = document.getElementById("supplier-product-name").value.trim();
        if (!supplierId || !name) { message.textContent = "Select a supplier and enter a product name."; return; }
        const payload = {
            supplier_id: supplierId,
            name,
            supplier_sku: document.getElementById("supplier-product-sku").value.trim() || null,
            brand: document.getElementById("supplier-product-brand").value.trim() || null,
            category: document.getElementById("supplier-product-category").value.trim() || null,
            pack_size: document.getElementById("supplier-product-pack").value.trim() || null,
            product_type: document.getElementById("supplier-product-type").value,
            regulatory_identifier: document.getElementById("supplier-product-regulatory-id").value.trim() || null,
            product_url: document.getElementById("supplier-product-url").value.trim() || null,
            marketplace_product_id: document.getElementById("supplier-product-marketplace").value || null
        };
        try {
            await authedRequest("/admin/supplier-catalogue/products", {method:"POST", body:JSON.stringify(payload)});
            message.textContent = "Supplier product saved.";
            e.target.reset();
            await loadSupplierCatalogue();
        } catch (err) { message.textContent = "Save failed: " + err.message; }
    }

    async function onSupplierOfferSubmit(e) {
        e.preventDefault();
        const message = document.getElementById("supplier-offer-message");
        const productId = document.getElementById("supplier-offer-product").value;
        if (!productId) { message.textContent = "Select a supplier product."; return; }
        const price = document.getElementById("supplier-offer-price").value;
        const moq = document.getElementById("supplier-offer-moq").value;
        const minValue = document.getElementById("supplier-offer-value").value;
        const payload = {
            supplier_product_id: productId,
            currency: "AUD",
            wholesale_price: price === "" ? null : Number(price),
            minimum_order_quantity: moq === "" ? null : Number(moq),
            minimum_order_value: minValue === "" ? null : Number(minValue),
            order_unit: document.getElementById("supplier-offer-unit").value.trim() || null,
            delivery_method: document.getElementById("supplier-offer-delivery").value.trim() || null,
            status: document.getElementById("supplier-offer-status").value
        };
        try {
            await authedRequest("/admin/supplier-catalogue/offers", {method:"POST", body:JSON.stringify(payload)});
            message.textContent = "Wholesale offer saved.";
            e.target.reset();
            await loadSupplierCatalogue();
        } catch (err) { message.textContent = "Save failed: " + err.message; }
    }

    async function previewSupplierCsv() {
        const fileInput = document.getElementById("supplier-csv-file");
        const message = document.getElementById("supplier-csv-message");
        const preview = document.getElementById("supplier-csv-preview");
        const importButton = document.getElementById("supplier-csv-import-btn");
        const file = fileInput.files && fileInput.files[0];
        pendingSupplierCsvText = null;
        importButton.hidden = true;
        preview.hidden = true;
        preview.innerHTML = "";
        if (!file) { message.textContent = "Choose a CSV file first."; return; }
        if (file.size > 1000000) { message.textContent = "The file exceeds the 1 MB limit."; return; }
        try {
            const csvText = await file.text();
            const result = await authedRequest("/admin/suppliers/import/preview", {
                method: "POST",
                body: JSON.stringify({ csv_text: csvText })
            });
            pendingSupplierCsvText = csvText;
            message.textContent = `Preview: ${result.total_rows} rows; ${result.ready_count} ready; ${result.duplicate_count} duplicates; ${result.error_count} with errors.`;
            preview.innerHTML = `
                <table class="admin-table">
                    <thead><tr><th>CSV row</th><th>Company</th><th>Decision</th><th>Notes</th></tr></thead>
                    <tbody>${result.rows.map((row) => {
                        const issues = [...(row.errors || []), ...(row.warnings || [])];
                        if (row.duplicate_of) issues.push("Possible duplicate of " + row.duplicate_of);
                        const decision = row.errors.length ? "Invalid" : row.duplicate_of ? "Skip duplicate" : "Ready";
                        return `<tr>
                            <td>${escapeHtml(row.row_number)}</td>
                            <td>${escapeHtml(row.company_name || "(missing company name)")}</td>
                            <td>${escapeHtml(decision)}</td>
                            <td>${escapeHtml(issues.join(" "))}</td>
                        </tr>`;
                    }).join("")}</tbody>
                </table>`;
            preview.hidden = false;
            if (supplierAdminUser.role === "super_admin" && result.ready_count > 0) {
                importButton.hidden = false;
                importButton.disabled = false;
            }
        } catch (err) {
            message.textContent = "Preview failed: " + err.message;
        }
    }

    async function confirmSupplierCsvImport() {
        if (!pendingSupplierCsvText || supplierAdminUser.role !== "super_admin") return;
        const ready = document.getElementById("supplier-csv-message").textContent;
        if (!confirm("Import the eligible supplier rows now? Duplicate and invalid rows will be skipped. " + ready)) return;
        const button = document.getElementById("supplier-csv-import-btn");
        const message = document.getElementById("supplier-csv-message");
        button.disabled = true;
        try {
            const result = await authedRequest("/admin/suppliers/import", {
                method: "POST",
                body: JSON.stringify({ csv_text: pendingSupplierCsvText })
            });
            message.textContent = `Import complete: ${result.imported_count} added; ${result.skipped_count} skipped.`;
            pendingSupplierCsvText = null;
            button.hidden = true;
            document.getElementById("supplier-csv-file").value = "";
            await loadSuppliers();
        } catch (err) {
            message.textContent = "Import failed: " + err.message;
            button.disabled = false;
        }
    }

    async function loadSuppliers() {
        const params = new URLSearchParams();
        const search = document.getElementById("supplier-search").value.trim();
        const contactStatus = document.getElementById("supplier-filter-status").value;
        if (search) params.set("search", search);
        if (contactStatus) params.set("contact_status", contactStatus);
        const suffix = params.toString() ? "?" + params.toString() : "";
        const suppliers = await authedRequest("/admin/suppliers" + suffix);
        cachedSuppliers = suppliers;
        renderSuppliersTable(suppliers);
        populateSupplierCatalogueSelect();
    }

    function renderSuppliersTable(suppliers) {
        const tbody = document.getElementById("suppliers-tbody");
        if (!suppliers.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="admin-table__loading">No supplier records found.</td></tr>';
            return;
        }
        tbody.innerHTML = suppliers.map((s) => `
            <tr data-id="${escapeHtml(s.id)}">
                <td><strong>${escapeHtml(s.company_name)}</strong><br><span class="admin-muted">${escapeHtml(s.website || "")}</span></td>
                <td>${escapeHtml(String(s.segment).replaceAll("_", " "))}</td>
                <td>${escapeHtml([s.location, s.state, s.country].filter(Boolean).join(", "))}</td>
                <td>${escapeHtml(String(s.contact_status).replaceAll("_", " "))}</td>
                <td>${escapeHtml(String(s.verification_status).replaceAll("_", " "))}</td>
                <td>${Number(s.fit_score)}/100</td>
                <td class="admin-table__actions">
                    <button type="button" class="button button-outline admin-supplier-edit-btn">Edit</button>
                    ${supplierAdminUser && supplierAdminUser.role === "super_admin" ? '<button type="button" class="button admin-supplier-archive-btn admin-delete-btn--danger">Archive</button>' : ""}
                </td>
            </tr>`).join("");

        tbody.querySelectorAll(".admin-supplier-edit-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = e.target.closest("tr").dataset.id;
                const supplier = cachedSuppliers.find((item) => item.id === id);
                if (supplier) fillSupplierForm(supplier);
            });
        });
        tbody.querySelectorAll(".admin-supplier-archive-btn").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
                const id = e.target.closest("tr").dataset.id;
                if (!confirm("Archive this supplier record? It will be retained and can be audited.")) return;
                try {
                    await authedRequest("/admin/suppliers/" + encodeURIComponent(id) + "/archive", { method: "POST" });
                    await loadSuppliers();
                } catch (err) { alert(err.message); }
            });
        });
    }

    function fillSupplierForm(s) {
        editingSupplierId = s.id;
        document.getElementById("supplier-form-title").textContent = "Edit Supplier";
        document.getElementById("supplier-submit-btn").textContent = "Save Changes";
        document.getElementById("supplier-cancel-edit").hidden = false;
        document.getElementById("supplier-company").value = s.company_name || "";
        document.getElementById("supplier-website").value = s.website || "";
        document.getElementById("supplier-segment").value = s.segment || "brand_owner";
        document.getElementById("supplier-state").value = s.state || "";
        document.getElementById("supplier-location").value = s.location || "";
        document.getElementById("supplier-legal-entity").value = s.legal_entity || "";
        document.getElementById("supplier-type").value = s.supplier_type || "";
        document.getElementById("supplier-regulatory-scope").value = s.regulatory_scope || "";
        document.getElementById("supplier-partnership-interest").value = s.partnership_interest || "";
        document.getElementById("supplier-last-contacted").value = s.last_contacted_at ? s.last_contacted_at.slice(0, 10) : "";
        document.getElementById("supplier-next-follow-up").value = s.next_follow_up_at ? s.next_follow_up_at.slice(0, 10) : "";
        document.getElementById("supplier-objection").value = s.objection || "";
        document.getElementById("supplier-contact").value = s.public_business_contact || "";
        document.getElementById("supplier-source").value = s.source_url || "";
        document.getElementById("supplier-portal").value = s.supplier_portal_url || "";
        document.getElementById("supplier-account-required").value = s.account_required == null ? "" : String(s.account_required);
        document.getElementById("supplier-catalogue-access").value = s.catalogue_access || "unknown";
        document.getElementById("supplier-api-available").value = s.api_available == null ? "" : String(s.api_available);
        document.getElementById("supplier-csv-available").value = s.csv_available == null ? "" : String(s.csv_available);
        document.getElementById("supplier-categories").value = (s.product_categories || []).join(", ");
        document.getElementById("supplier-fit").value = s.fit_score || 0;
        document.getElementById("supplier-verification").value = s.verification_status || "unverified";
        document.getElementById("supplier-contact-status").value = s.contact_status || "researching";
        document.getElementById("supplier-notes").value = s.notes || "";
        document.getElementById("supplier-form").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function resetSupplierForm() {
        editingSupplierId = null;
        const form = document.getElementById("supplier-form");
        form.reset();
        document.getElementById("supplier-form-title").textContent = "Add a Supplier";
        document.getElementById("supplier-submit-btn").textContent = "Add Supplier";
        document.getElementById("supplier-cancel-edit").hidden = true;
        document.getElementById("supplier-fit").value = 0;
        clearFormError(form);
    }

    async function onSupplierFormSubmit(e) {
        e.preventDefault();
        const form = e.target;
        clearFormError(form);
        const companyName = document.getElementById("supplier-company").value.trim();
        if (!companyName) {
            showFormError(form, "Company name is required.");
            return;
        }
        const payload = {
            company_name: companyName,
            website: document.getElementById("supplier-website").value.trim() || null,
            segment: document.getElementById("supplier-segment").value,
            country: "Australia",
            state: document.getElementById("supplier-state").value || null,
            location: document.getElementById("supplier-location").value.trim() || null,
            legal_entity: document.getElementById("supplier-legal-entity").value.trim() || null,
            supplier_type: document.getElementById("supplier-type").value.trim() || null,
            regulatory_scope: document.getElementById("supplier-regulatory-scope").value.trim() || null,
            partnership_interest: document.getElementById("supplier-partnership-interest").value || null,
            last_contacted_at: document.getElementById("supplier-last-contacted").value ? document.getElementById("supplier-last-contacted").value + "T00:00:00" : null,
            next_follow_up_at: document.getElementById("supplier-next-follow-up").value ? document.getElementById("supplier-next-follow-up").value + "T00:00:00" : null,
            objection: document.getElementById("supplier-objection").value.trim() || null,
            public_business_contact: document.getElementById("supplier-contact").value.trim() || null,
            source_url: document.getElementById("supplier-source").value.trim() || null,
            supplier_portal_url: document.getElementById("supplier-portal").value.trim() || null,
            account_required: document.getElementById("supplier-account-required").value === "" ? null : document.getElementById("supplier-account-required").value === "true",
            catalogue_access: document.getElementById("supplier-catalogue-access").value,
            api_available: document.getElementById("supplier-api-available").value === "" ? null : document.getElementById("supplier-api-available").value === "true",
            csv_available: document.getElementById("supplier-csv-available").value === "" ? null : document.getElementById("supplier-csv-available").value === "true",
            product_categories: document.getElementById("supplier-categories").value.split(",").map((v) => v.trim()).filter(Boolean),
            fit_score: Math.max(0, Math.min(100, parseInt(document.getElementById("supplier-fit").value || "0", 10))),
            verification_status: document.getElementById("supplier-verification").value,
            contact_status: document.getElementById("supplier-contact-status").value,
            notes: document.getElementById("supplier-notes").value.trim() || null
        };
        try {
            if (editingSupplierId) {
                await authedRequest("/admin/suppliers/" + encodeURIComponent(editingSupplierId), {
                    method: "PATCH", body: JSON.stringify(payload)
                });
            } else {
                await authedRequest("/admin/suppliers", {
                    method: "POST", body: JSON.stringify(payload)
                });
            }
            resetSupplierForm();
            await loadSuppliers();
        } catch (err) {
            showFormError(form, err.message);
        }
    }

    /* ============================================================
       PRODUCTS
    ============================================================ */

    let editingProductId = null;

    async function initProducts(me) {
        try {
            await loadProducts();
            document.getElementById("products-manager").hidden = false;
        } catch (err) {
            document.getElementById("products-denied").hidden = false;
            return;
        }

        document.getElementById("product-form").addEventListener("submit", onProductFormSubmit);
        const stripeSyncButton = document.getElementById("stripe-price-sync-btn");
        if (stripeSyncButton && me.role === "super_admin") {
            stripeSyncButton.hidden = false;
            stripeSyncButton.addEventListener("click", onStripePriceSync);
        }
        document.getElementById("product-cancel-edit").addEventListener("click", resetProductForm);
        document.getElementById("product-content-type").addEventListener("change", updateDigitalContentVisibility);
        initProductLangTabs();
    }

    async function onStripePriceSync() {
        const button = document.getElementById("stripe-price-sync-btn");
        const message = document.getElementById("stripe-price-sync-message");
        button.disabled = true;
        message.textContent = "Checking Stripe configuration…";
        try {
            const preview = await authedRequest("/admin/products/stripe-prices/preview");
            if (preview.missing_price_ids === 0) {
                message.textContent = "All catalogue products already have verified Stripe Price IDs.";
                return;
            }
            const priceList = (preview.products || []).map((p) =>
                p.id + " — " + p.name + " — AUD " + Number(p.price).toFixed(2)
            ).join("\n");
            const approved = confirm(
                "Before continuing, verify that every amount below is genuinely intended to be AUD. " +
                "The database does not currently store an independent currency field.\n\n" +
                priceList + "\n\n" +
                "Create " + preview.missing_price_ids + " one-time AUD Stripe Prices in " +
                preview.mode.toUpperCase() + " mode for " +
                (preview.account_name || "Stripe account") + " (" + preview.account_id + ")?\n\n" +
                "This uses the Stripe account configured on the backend. Products will remain hidden. " +
                "No customer payments will be taken."
            );
            if (!approved) {
                message.textContent = "No Stripe changes were made.";
                return;
            }
            message.textContent = "Creating and verifying Stripe Prices…";
            const result = await authedRequest("/admin/products/stripe-prices/sync", { method: "POST", body: JSON.stringify({ confirm_catalogue_prices_are_aud: true }) });
            message.textContent =
                "Stripe " + result.mode.toUpperCase() + " mode: " + result.created +
                " created, " + result.reused + " reused, " + result.errors.length + " errors. " +
                "Products remain hidden.";
            if (result.errors.length) {
                message.textContent += " Review errors: " + result.errors.map((e) => e.product_id + " — " + e.reason).join(" | ");
            }
            await loadProducts();
        } catch (err) {
            message.textContent = "Stripe setup failed: " + err.message;
        } finally {
            button.disabled = false;
        }
    }

    function updateDigitalContentVisibility() {
        const isDigital = document.getElementById("product-content-type").value === "digital_text";
        document.getElementById("product-digital-content-wrap").hidden = !isDigital;
    }

    async function loadProducts() {
        const products = await authedRequest("/admin/products");
        renderProductsTable(products);
    }

    function renderProductsTable(products) {
        const tbody = document.getElementById("products-tbody");

        if (!products.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="admin-table__loading">No products yet.</td></tr>';
            return;
        }

        tbody.innerHTML = products
            .map(
                (p) => `
                <tr data-id="${escapeHtml(p.id)}">
                    <td>
                        <span class="admin-product-name">${escapeHtml(p.icon)} ${escapeHtml(displayName(p))}</span>
                        <span class="admin-product-desc">${escapeHtml(displayDescription(p))}</span>
                        <span class="admin-product-langs">${languageBadges(p)}</span>
                    </td>
                    <td>${escapeHtml(p.category)}${String(p.content_type || "").startsWith("digital_") ? ' <span class="admin-muted" title="Digital product">🔒</span>' : ""}</td>
                    <td>${money(p.price)}</td>
                    <td>
                        <span class="admin-status ${p.is_active ? "admin-status--active" : "admin-status--inactive"}">
                            ${p.is_active ? "Active" : "Hidden"}
                        </span>
                    </td>
                    <td class="admin-table__actions">
                        <button type="button" class="button button-outline admin-edit-btn">Edit</button>
                        <button type="button" class="button admin-delete-btn admin-delete-btn--danger">Delete</button>
                    </td>
                </tr>`
            )
            .join("");

        tbody.querySelectorAll(".admin-edit-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = e.target.closest("tr").dataset.id;
                const product = products.find((p) => p.id === id);
                if (product) fillProductForm(product);
            });
        });

        tbody.querySelectorAll(".admin-delete-btn").forEach((btn) => {
            btn.addEventListener("click", async (e) => {
                const id = e.target.closest("tr").dataset.id;
                if (!confirm("Delete this product? This can't be undone.")) return;

                try {
                    await authedRequest("/admin/products/" + encodeURIComponent(id), { method: "DELETE" });
                    await loadProducts();
                } catch (err) {
                    alert(err.message);
                }
            });
        });
    }

    function fillProductForm(product) {
        editingProductId = product.id;
        document.getElementById("product-form-title").textContent = "Edit Product";
        document.getElementById("product-submit-btn").textContent = "Save Changes";
        document.getElementById("product-cancel-edit").hidden = false;

        document.getElementById("product-id").value = product.id;
        document.getElementById("product-id").disabled = true;
        document.getElementById("product-price").value = product.price;
        document.getElementById("product-category").value = product.category;
        document.getElementById("product-icon").value = product.icon;
        setSelectedBadges(product.badges || []);
        document.getElementById("product-stripe-link").value = product.stripe_payment_link || "";
        document.getElementById("product-internal-notes").value = product.internal_notes || "";
        document.getElementById("product-active").checked = product.is_active;
        document.getElementById("product-content-type").value = product.content_type || "physical";
        document.getElementById("product-digital-content").value = product.digital_content || "";
        updateDigitalContentVisibility();

        LANGUAGES.forEach((l) => {
            const nameInput = document.querySelector(`.product-name-input[data-lang="${l.code}"]`);
            const descInput = document.querySelector(`.product-description-input[data-lang="${l.code}"]`);
            if (nameInput) nameInput.value = (product.name_i18n && product.name_i18n[l.code]) || "";
            if (descInput) descInput.value = (product.description_i18n && product.description_i18n[l.code]) || "";
        });
        refreshLangTabDots();
        switchLangTab("en");

        document.getElementById("product-form").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function setSelectedBadges(badges) {
        const select = document.getElementById("product-badges");
        Array.from(select.options).forEach((opt) => {
            opt.selected = badges.includes(opt.value);
        });
    }

    function getSelectedBadges() {
        return Array.from(document.getElementById("product-badges").selectedOptions).map((opt) => opt.value);
    }

    function resetProductForm() {
        editingProductId = null;
        const form = document.getElementById("product-form");
        form.reset();
        document.getElementById("product-id").disabled = false;
        document.getElementById("product-form-title").textContent = "Add a Product";
        document.getElementById("product-submit-btn").textContent = "Add Product";
        document.getElementById("product-cancel-edit").hidden = true;
        document.getElementById("product-active").checked = false;
        setSelectedBadges([]);
        document.getElementById("product-content-type").value = "physical";
        document.getElementById("product-digital-content").value = "";
        document.getElementById("product-internal-notes").value = "";
        updateDigitalContentVisibility();
        document.querySelectorAll(".product-name-input, .product-description-input").forEach((el) => (el.value = ""));
        refreshLangTabDots();
        switchLangTab("en");
        clearFormError(form);
    }

    function switchLangTab(lang) {
        document.querySelectorAll(".admin-lang-tab").forEach((tab) => {
            tab.classList.toggle("is-active", tab.dataset.lang === lang);
        });
        document.querySelectorAll(".admin-lang-panel").forEach((panel) => {
            panel.hidden = panel.dataset.langPanel !== lang;
        });
    }

    function refreshLangTabDots() {
        LANGUAGES.forEach((l) => {
            const nameInput = document.querySelector(`.product-name-input[data-lang="${l.code}"]`);
            const dot = document.querySelector(`.admin-lang-tab__dot[data-dot="${l.code}"]`);
            if (!dot) return;
            dot.hidden = !(nameInput && nameInput.value.trim());
        });
    }

    function initProductLangTabs() {
        document.querySelectorAll(".admin-lang-tab").forEach((tab) => {
            tab.addEventListener("click", () => switchLangTab(tab.dataset.lang));
        });
        document.querySelectorAll(".product-name-input").forEach((input) => {
            input.addEventListener("input", refreshLangTabDots);
        });
    }

    async function onProductFormSubmit(e) {
        e.preventDefault();
        const form = e.target;
        clearFormError(form);

        const badges = getSelectedBadges();

        const name_i18n = {};
        const description_i18n = {};
        LANGUAGES.forEach((l) => {
            const nameInput = document.querySelector(`.product-name-input[data-lang="${l.code}"]`);
            const descInput = document.querySelector(`.product-description-input[data-lang="${l.code}"]`);
            const nameVal = nameInput ? nameInput.value.trim() : "";
            const descVal = descInput ? descInput.value.trim() : "";
            if (nameVal) name_i18n[l.code] = nameVal;
            if (descVal) description_i18n[l.code] = descVal;
        });

        if (!name_i18n.en) {
            showFormError(form, "English name is required (other languages are optional and fall back to English if left blank).");
            switchLangTab("en");
            return;
        }

        const contentType = document.getElementById("product-content-type").value;
        const digitalContent = document.getElementById("product-digital-content").value.trim();

        if (contentType === "digital_text" && !digitalContent) {
            showFormError(form, "Add the locked content text, or switch Content Type back to Physical.");
            return;
        }

        const payload = {
            name_i18n,
            description_i18n,
            price: parseFloat(document.getElementById("product-price").value),
            category: document.getElementById("product-category").value,
            icon: document.getElementById("product-icon").value.trim() || "💊",
            badges,
            stripe_payment_link: document.getElementById("product-stripe-link").value.trim() || null,
            internal_notes: document.getElementById("product-internal-notes").value.trim() || null,
            is_active: document.getElementById("product-active").checked,
            content_type: contentType,
            digital_content: contentType === "digital_text" ? digitalContent : null
        };

        try {
            if (editingProductId) {
                await authedRequest("/admin/products/" + encodeURIComponent(editingProductId), {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });
            } else {
                const id = document.getElementById("product-id").value.trim();
                if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
                    showFormError(form, "Product ID must be lowercase letters, numbers, and dashes only (e.g. vitamin-c-1000mg).");
                    return;
                }
                await authedRequest("/admin/products", {
                    method: "POST",
                    body: JSON.stringify(Object.assign({ id }, payload))
                });
            }

            resetProductForm();
            await loadProducts();
        } catch (err) {
            showFormError(form, err.message);
        }
    }

    /* ============================================================
       SUPPLIER PURCHASE ORDERS
    ============================================================ */

    async function initPurchaseOrders() {
        const tab = document.getElementById("purchase-orders-tab-btn");
        try {
            const [orders, suppliers, purchaseOrders] = await Promise.all([
                authedRequest("/admin/orders"),
                authedRequest("/admin/suppliers?limit=100"),
                authedRequest("/admin/purchase-orders")
            ]);
            tab.hidden = false;
            const paidOrders = orders.filter((o) => o.status === "paid");
            const orderSelect = document.getElementById("po-customer-order");
            orderSelect.innerHTML = '<option value="">Select paid customer order</option>' +
                paidOrders.map((o) => '<option value="' + escapeHtml(o.id) + '">#' + escapeHtml(o.id.slice(0, 8)) +
                    ' — ' + escapeHtml(o.customer_name || o.customer_email || "Guest") + ' — ' + money(o.amount_total) + '</option>').join("");
            const supplierSelect = document.getElementById("po-supplier");
            supplierSelect.innerHTML = '<option value="">Select supplier</option>' +
                suppliers.map((s) => '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.company_name) + '</option>').join("");
            const linesContainer = document.getElementById("po-lines");
            let cachedProducts = [];
            const updateLineOptions = () => {
                const selectedOrder = paidOrders.find((o) => o.id === orderSelect.value);
                const orderedProductIds = new Set((selectedOrder?.items || []).map((item) => item.product_id || item.id).filter(Boolean));
                linesContainer.querySelectorAll(".po-product-select").forEach((select) => {
                    const previous = select.value;
                    select.innerHTML = '<option value="">Select mapped supplier product</option>' +
                        cachedProducts.filter((p) => p.is_available && p.marketplace_product_id && orderedProductIds.has(p.marketplace_product_id)).map((p) =>
                            '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(p.name) +
                            (p.supplier_sku ? ' — ' + escapeHtml(p.supplier_sku) : '') + '</option>'
                        ).join("");
                    if ([...select.options].some((option) => option.value === previous)) select.value = previous;
                    select.disabled = !supplierSelect.value || !orderSelect.value;
                });
            };
            orderSelect.addEventListener("change", updateLineOptions);
            supplierSelect.addEventListener("change", async () => {
                linesContainer.querySelectorAll(".po-product-select").forEach((select) => {
                    select.disabled = true;
                    select.innerHTML = '<option value="">Loading products…</option>';
                });
                if (!supplierSelect.value) {
                    cachedProducts = [];
                    updateLineOptions();
                    return;
                }
                try {
                    cachedProducts = await authedRequest("/admin/supplier-catalogue/products?supplier_id=" +
                        encodeURIComponent(supplierSelect.value) + "&limit=500");
                    updateLineOptions();
                } catch (err) {
                    linesContainer.querySelectorAll(".po-product-select").forEach((select) => {
                        select.innerHTML = '<option value="">Could not load products</option>';
                    });
                }
            });
            linesContainer.addEventListener("change", async (event) => {
                if (!event.target.matches(".po-product-select")) return;
                const select = event.target;
                const summary = select.closest(".po-line").querySelector(".po-line-offer-summary");
                summary.textContent = "Checking confirmed AUD offer…";
                if (!select.value) { summary.textContent = "Choose a supplier product to check its confirmed offer."; return; }
                try {
                    const offers = await authedRequest("/admin/supplier-catalogue/offers?supplier_product_id=" +
                        encodeURIComponent(select.value) + "&status=confirmed");
                    const valid = offers.filter((o) => o.currency === "AUD" && o.wholesale_price !== null && o.wholesale_price !== undefined);
                    if (!valid.length) { summary.textContent = "No confirmed AUD wholesale offer. This product cannot be ordered yet."; return; }
                    const offer = valid[0];
                    summary.textContent = "Confirmed wholesale price: " + Number(offer.wholesale_price).toFixed(2) +
                        " AUD" + (offer.order_unit ? " per " + offer.order_unit : "") +
                        (offer.minimum_order_quantity ? " · Minimum quantity: " + offer.minimum_order_quantity : "");
                } catch (err) {
                    summary.textContent = "Could not verify the supplier offer.";
                }
            });
            document.getElementById("po-add-line").addEventListener("click", () => {
                const line = document.createElement("div");
                line.className = "po-line admin-form__grid";
                line.innerHTML = '<div><label>Supplier catalogue product</label><select class="po-product-select" required disabled><option value="">Select supplier first</option></select></div>' +
                    '<div><label>Quantity</label><input class="po-quantity-input" type="number" min="0.001" max="100000" step="0.001" value="1" required></div>' +
                    '<div class="admin-form__span2"><p class="po-line-offer-summary" role="status">Choose a supplier product to check its confirmed offer.</p></div>' +
                    '<div class="admin-form__span2"><button type="button" class="button button-outline po-remove-line">Remove line</button></div>';
                linesContainer.appendChild(line);
                updateLineOptions();
                line.querySelector(".po-remove-line").addEventListener("click", () => line.remove());
            });
            document.getElementById("purchase-order-form").addEventListener("submit", async (event) => {
                event.preventDefault();
                const message = document.getElementById("po-create-message");
                message.textContent = "";
                const lines = [...linesContainer.querySelectorAll(".po-line")].map((line) => ({
                    supplier_product_id: line.querySelector(".po-product-select").value,
                    quantity: Number(line.querySelector(".po-quantity-input").value)
                }));
                if (!orderSelect.value || !supplierSelect.value || !lines.length ||
                    lines.some((line) => !line.supplier_product_id || !Number.isFinite(line.quantity) || line.quantity <= 0) ||
                    new Set(lines.map((line) => line.supplier_product_id)).size !== lines.length) {
                    message.textContent = "Select a paid order, supplier, unique product lines and valid quantities.";
                    return;
                }
                const payload = {
                    order_id: orderSelect.value,
                    supplier_id: supplierSelect.value,
                    lines,
                    notes: document.getElementById("po-notes").value.trim() || null
                };
                try {
                    await authedRequest("/admin/purchase-orders", { method: "POST", body: JSON.stringify(payload) });
                    message.textContent = "Draft purchase order created. It has not been sent to the supplier.";
                    document.getElementById("po-notes").value = "";
                    await refreshPurchaseOrders();
                } catch (err) { message.textContent = err.message; }
            });
            renderPurchaseOrders(purchaseOrders);
        } catch (err) {
            tab.hidden = true;
        }
    }

    async function refreshPurchaseOrders() {
        const rows = await authedRequest("/admin/purchase-orders");
        renderPurchaseOrders(rows);
    }

    function renderPurchaseOrders(rows) {
        const tbody = document.getElementById("purchase-orders-tbody");
        if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="admin-table__loading">No supplier purchase orders yet.</td></tr>';
            return;
        }
        tbody.innerHTML = rows.map((po) => {
            const items = (po.items || []).map((item) => escapeHtml(item.name) + " × " + escapeHtml(item.quantity)).join("<br>");
            const statuses = ["draft", "submitted", "acknowledged", "fulfilled", "cancelled"];
            const options = statuses.map((s) => '<option value="' + s + '"' + (po.status === s ? " selected" : "") + '>' + s + '</option>').join("");
            return '<tr data-id="' + escapeHtml(po.id) + '">' +
                '<td>#' + escapeHtml(po.id.slice(0, 8)) + '</td>' +
                '<td>#' + escapeHtml(po.order_id.slice(0, 8)) + '</td>' +
                '<td>' + escapeHtml(po.supplier_name) + '</td>' +
                '<td>' + items + '</td>' +
                '<td>' + Number(po.amount_total).toFixed(2) + '</td>' +
                '<td>' + escapeHtml(po.status) + (po.supplier_reference ? '<br><small>' + escapeHtml(po.supplier_reference) + '</small>' : '') + '</td>' +
                '<td><select class="po-status-select">' + options + '</select> <button type="button" class="button button-outline po-status-save">Save</button></td>' +
                '</tr>';
        }).join("");
        tbody.querySelectorAll(".po-status-save").forEach((button) => {
            button.addEventListener("click", async (event) => {
                const row = event.target.closest("tr");
                const select = row.querySelector(".po-status-select");
                const nextStatus = select.value;
                const confirmations = {
                    submitted: "Have you actually sent this purchase order to the supplier using an agreed channel? This action only records the status in Health Management; it does not send an email or place an order.",
                    acknowledged: "Has the supplier actually acknowledged this purchase order? This action only records the supplier's response.",
                    fulfilled: "Has the supplier actually fulfilled this purchase order? This action only records the fulfilment status."
                };
                if (confirmations[nextStatus] && !window.confirm(confirmations[nextStatus])) {
                    await refreshPurchaseOrders();
                    return;
                }
                try {
                    await authedRequest("/admin/purchase-orders/" + encodeURIComponent(row.dataset.id) + "/status", {
                        method: "PATCH", body: JSON.stringify({ status: nextStatus })
                    });
                    await refreshPurchaseOrders();
                } catch (err) { alert(err.message); await refreshPurchaseOrders(); }
            });
        });
    }

    /* ============================================================
       ORDERS (manage_orders permission)
    ============================================================ */

    async function initOrders() {
        try {
            const orders = await authedRequest("/admin/orders");
            document.getElementById("orders-tab-btn").hidden = false;
            renderOrdersTable(orders);
            if (document.getElementById("operations-tab-btn") && !document.getElementById("operations-tab-btn").hidden) {
                renderOperationsOrderSummary(orders);
            }
        } catch (err) {
            // No permission (403) — just don't show the tab at all.
            const summaryStatus = document.getElementById("ops-order-status");
            if (summaryStatus && document.getElementById("operations-tab-btn") && !document.getElementById("operations-tab-btn").hidden) {
                summaryStatus.textContent = adminText("admin.operations.ordersError", "Order summary could not be loaded.");
            }
        }
    }

    function renderOrdersTable(orders) {
        const tbody = document.getElementById("orders-tbody");

        if (!orders.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="admin-table__loading">No orders yet.</td></tr>';
            return;
        }

        const DELIVERY_OPTIONS = ["pending", "shipped", "delivered", "canceled"];

        tbody.innerHTML = orders
            .map((o) => {
                const itemsSummary = (o.items || [])
                    .map((i) => `${escapeHtml(i.name)} ×${escapeHtml(i.qty)}`)
                    .join(", ");

                const ship = o.shipping_details || {};
                const addr = ship.address || {};
                const shippingSummary = o.shipping_details
                    ? [ship.name, addr.line1, addr.line2, addr.city, addr.state, addr.postal_code, addr.country, ship.phone]
                        .filter(Boolean).map(escapeHtml).join("<br>")
                    : "Address pending";
                const options = DELIVERY_OPTIONS.map(
                    (opt) => `<option value="${opt}" ${o.delivery_status === opt ? "selected" : ""}>${opt}</option>`
                ).join("");
                const canPrepareCustomerEmail = ["shipped", "delivered"].includes(o.delivery_status) &&
                    typeof o.customer_email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.customer_email);

                return `
                <tr data-id="${escapeHtml(o.id)}">
                    <td><span class="admin-muted">#${escapeHtml(o.id.slice(0, 8))}</span></td>
                    <td>${escapeHtml(o.customer_name || o.customer_email || "Guest")}<br><small class="admin-muted">${shippingSummary}</small></td>
                    <td>${itemsSummary || "—"}</td>
                    <td>${money(o.amount_total)}</td>
                    <td>
                        <span class="admin-status ${o.status === "paid" ? "admin-status--active" : "admin-status--inactive"}">
                            ${escapeHtml(o.status)}
                        </span>
                    </td>
                    <td>
                        <select class="admin-delivery-select">${options}</select>
                    </td>
                    <td>
                        <div class="admin-shipment-fields">
                            <input class="admin-shipping-carrier" aria-label="Shipping carrier" placeholder="Carrier" value="${escapeHtml(o.shipping_carrier || "")}">
                            <input class="admin-tracking-number" aria-label="Tracking number" placeholder="Tracking number" value="${escapeHtml(o.tracking_number || "")}">
                            <input class="admin-tracking-url" aria-label="Tracking URL" placeholder="HTTPS tracking URL" value="${escapeHtml(o.tracking_url || "")}">
                            <button type="button" class="button button-outline admin-save-shipment-btn">Save shipment</button>
                            <button type="button" class="button button-outline admin-customer-update-btn" data-customer-email="${escapeHtml(o.customer_email || "")}" data-delivery-status="${escapeHtml(o.delivery_status || "pending")}" ${canPrepareCustomerEmail ? "" : "disabled"} title="${canPrepareCustomerEmail ? "Opens a draft in your email app; review before sending." : "Available for shipped or delivered orders with a customer email on file."}">Prepare customer email</button>
                            <span class="admin-shipment-save-status" role="status" aria-live="polite"></span>
                        </div>
                        ${o.shipped_at ? '<small class="admin-muted">Shipped: ' + new Date(o.shipped_at).toLocaleString() + '</small>' : ''}
                        ${o.delivered_at ? '<small class="admin-muted">Delivered: ' + new Date(o.delivered_at).toLocaleString() + '</small>' : ''}
                    </td>
                </tr>`;
            })
            .join("");

        // Save delivery status and tracking details together in one PATCH.
        // Saving the dropdown immediately would race with the shipment-details save.
        tbody.querySelectorAll(".admin-customer-update-btn").forEach((button) => {
            button.addEventListener("click", (e) => {
                const row = e.target.closest("tr");
                const email = button.dataset.customerEmail || "";
                const deliveryStatus = button.dataset.deliveryStatus || "pending";
                if (!email || !["shipped", "delivered"].includes(deliveryStatus)) return;
                const orderId = row.dataset.id;
                const carrier = row.querySelector(".admin-shipping-carrier").value.trim();
                const trackingNumber = row.querySelector(".admin-tracking-number").value.trim();
                const rawTrackingUrl = row.querySelector(".admin-tracking-url").value.trim();
                let trackingUrl = "";
                if (rawTrackingUrl) {
                    try {
                        const parsed = new URL(rawTrackingUrl);
                        if (
                            parsed.protocol === "https:" && parsed.hostname &&
                            !parsed.username && !parsed.password &&
                            !/[\\s\\u0000-\\u001f]/.test(rawTrackingUrl)
                        ) trackingUrl = parsed.href;
                    } catch (_) { /* Leave an invalid optional link out of the draft. */ }
                }
                const statusLabel = deliveryStatus === "delivered" ? "delivered" : "shipped";
                const subject = "Health Management order update — #" + orderId.slice(0, 8).toUpperCase();
                const body = [
                    "Hello,",
                    "",
                    "Your Health Management order #" + orderId.slice(0, 8).toUpperCase() + " has been " + statusLabel + ".",
                    carrier ? "Carrier: " + carrier : "",
                    trackingNumber ? "Tracking number: " + trackingNumber : "",
                    trackingUrl ? "Track your delivery: " + trackingUrl : "",
                    "",
                    "Thank you,",
                    "Health Management"
                ].filter(Boolean).join("\n");
                const mailto = "mailto:" + encodeURIComponent(email) +
                    "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
                window.location.href = mailto;
                const status = row.querySelector(".admin-shipment-save-status");
                if (status) status.textContent = "Your email app should open with a draft. Review it before sending.";
            });
        });

        tbody.querySelectorAll(".admin-save-shipment-btn").forEach((button) => {
            button.addEventListener("click", async (e) => {
                const row = e.target.closest("tr");
                const id = row.dataset.id;
                const status = row.querySelector(".admin-shipment-save-status");
                const payload = {
                    delivery_status: row.querySelector(".admin-delivery-select").value,
                    shipping_carrier: row.querySelector(".admin-shipping-carrier").value.trim() || null,
                    tracking_number: row.querySelector(".admin-tracking-number").value.trim() || null,
                    tracking_url: row.querySelector(".admin-tracking-url").value.trim() || null
                };
                button.disabled = true;
                button.textContent = "Saving…";
                if (status) status.textContent = "";
                try {
                    const savedOrder = await authedRequest("/admin/orders/" + encodeURIComponent(id) + "/delivery", {
                        method: "PATCH", body: JSON.stringify(payload)
                    });
                    const emailButton = row.querySelector(".admin-customer-update-btn");
                    if (emailButton) {
                        emailButton.dataset.deliveryStatus = savedOrder.delivery_status || "pending";
                        const canPrepare = ["shipped", "delivered"].includes(emailButton.dataset.deliveryStatus) &&
                            typeof emailButton.dataset.customerEmail === "string" &&
                            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailButton.dataset.customerEmail);
                        emailButton.disabled = !canPrepare;
                    }
                    button.textContent = "Saved";
                    if (status) status.textContent = "Shipment details saved.";
                    setTimeout(() => { button.textContent = "Save shipment"; }, 1600);
                } catch (err) {
                    button.textContent = "Save shipment";
                    if (status) status.textContent = "Save failed: " + (err.message || "Please try again.");
                } finally {
                    button.disabled = false;
                }
            });
        });
    }

    /* ============================================================
       REPORTS (view_reports permission)
    ============================================================ */

    async function initReports() {
        try {
            const reports = await authedRequest("/admin/reports");
            document.getElementById("reports-tab-btn").hidden = false;
            renderReportsTable(reports);
        } catch (err) {
            // No permission (403) — just don't show the tab at all.
        }
    }

    function renderReportsTable(reports) {
        const tbody = document.getElementById("reports-tbody");

        if (!reports.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="admin-table__loading">No reports submitted yet.</td></tr>';
            return;
        }

        tbody.innerHTML = reports
            .map((r) => {
                const date = new Date(r.created_at).toLocaleDateString();
                const preview = r.summary.length > 90 ? r.summary.slice(0, 90) + "…" : r.summary;

                return `
                <tr data-id="${escapeHtml(r.id)}">
                    <td>${date}</td>
                    <td>${escapeHtml(r.customer_name || r.customer_email || "Guest")}</td>
                    <td><span class="admin-status ${r.tier === "customized" ? "admin-status--active" : "admin-status--inactive"}">${escapeHtml(r.tier)}</span></td>
                    <td>${escapeHtml(r.risk_level)}</td>
                    <td>${escapeHtml(preview)}</td>
                    <td class="admin-table__actions">
                        <button type="button" class="button button-outline admin-view-report-btn">View</button>
                    </td>
                </tr>`;
            })
            .join("");

        tbody.querySelectorAll(".admin-view-report-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const id = e.target.closest("tr").dataset.id;
                const report = reports.find((r) => r.id === id);
                if (!report) return;

                const details = [
                    "Symptoms: " + (report.input.symptom_details || "—"),
                    "Breakfast: " + (report.input.breakfast || "—"),
                    "Lunch: " + (report.input.lunch || "—"),
                    "Dinner: " + (report.input.dinner || "—"),
                    "Sleep: " + (report.input.sleep || "—"),
                    "",
                    "Summary: " + report.summary,
                    "Risk level: " + report.risk_level,
                    "Recommendations:",
                    ...report.recommendations.map((rec) => "  • " + rec)
                ].join("\n");

                alert(details);
            });
        });
    }

    /* ============================================================
       OPERATORS (super admin only)
    ============================================================ */

    async function initOperators(me) {
        document.getElementById("operator-form").addEventListener("submit", (e) => onOperatorFormSubmit(e, me));
        const search = document.getElementById("operator-search");
        if (search) search.addEventListener("input", filterOperators);
        await loadOperators(me);
    }

    function filterOperators() {
        const query = (document.getElementById("operator-search")?.value || "").trim().toLowerCase();
        const rows = Array.from(document.querySelectorAll("#operators-tbody tr[data-search]"));
        rows.forEach((row) => { row.hidden = Boolean(query) && !row.dataset.search.includes(query); });
        const status = document.getElementById("operator-status");
        if (status) status.textContent = query ? adminText("admin.operator.matches", "Matching operators") + ": " + rows.filter((row) => !row.hidden).length : "";
    }

    async function loadOperators(me) {
        try {
            const operators = await authedRequest("/admin/operators");
            renderOperatorsTable(operators, me);
            filterOperators();
        } catch (err) {
            document.getElementById("operators-tbody").innerHTML =
                '<tr><td colspan="5" class="admin-table__loading">' + escapeHtml(err.message) + "</td></tr>";
        }
    }

    function renderOperatorsTable(operators, me) {
        const tbody = document.getElementById("operators-tbody");
        if (!operators.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="admin-table__loading" data-i18n="admin.operator.none">No operators yet.</td></tr>';
            return;
        }
        const permissionLabels = {
            manage_products: ["admin.permission.productsShort", "Products"],
            manage_orders: ["admin.permission.ordersShort", "Orders & Delivery"],
            manage_reports: ["admin.permission.reports", "Reports (currently unavailable)"],
            manage_suppliers: ["admin.permission.suppliersShort", "Supplier CRM"]
        };
        tbody.innerHTML = operators.map((op) => {
            const isSelf = op.id === me.id;
            const isSuper = op.role === "super_admin";
            const perms = op.permissions || {};
            const permCheckboxes = Object.keys(permissionLabels).map((key) => {
                const [translationKey, fallback] = permissionLabels[key];
                return `<label class="admin-perm-toggle">
                    <input type="checkbox" class="admin-perm-checkbox" data-permission="${key}" ${perms[key] ? "checked" : ""}>
                    <span data-i18n="${translationKey}">${fallback}</span>
                </label>`;
            }).join("");
            const roleKey = isSuper ? "admin.role.super" : "admin.role.operator";
            const roleFallback = isSuper ? "Super Admin" : "Operator";
            return `<tr data-id="${escapeHtml(op.id)}" data-search="${escapeHtml((op.name + " " + op.email + " " + roleFallback).toLowerCase())}">
                <td>${escapeHtml(op.name)}${isSelf ? ' <span data-i18n="admin.operator.you">(you)</span>' : ""}</td>
                <td>${escapeHtml(op.email)}</td>
                <td data-i18n="${roleKey}">${roleFallback}</td>
                <td>${isSuper ? '<span class="admin-muted" data-i18n="admin.operator.fullAccess">Full access</span>' : `<div class="admin-perm-toggles">${permCheckboxes}</div>`}</td>
                <td class="admin-table__actions">${isSuper ? "" : '<button type="button" class="button admin-remove-operator-btn admin-delete-btn--danger" data-i18n="admin.operator.remove">Remove</button>'}</td>
            </tr>`;
        }).join("");

        tbody.querySelectorAll(".admin-perm-checkbox").forEach((checkbox) => {
            checkbox.addEventListener("change", async (event) => {
                const row = event.target.closest("tr");
                const previousValue = !event.target.checked;
                const checkboxes = Array.from(row.querySelectorAll(".admin-perm-checkbox"));
                const permissions = {};
                checkboxes.forEach((box) => { permissions[box.dataset.permission] = box.checked; box.disabled = true; });
                const status = document.getElementById("operator-status");
                if (status) status.textContent = adminText("admin.operator.saving", "Saving permission changes…");
                try {
                    await authedRequest("/admin/operators/" + encodeURIComponent(row.dataset.id), {
                        method: "PATCH", body: JSON.stringify({ permissions })
                    });
                    if (status) status.textContent = adminText("admin.operator.saved", "Permissions saved.");
                } catch (err) {
                    event.target.checked = previousValue;
                    if (status) status.textContent = adminText("admin.operator.saveFailed", "Could not save permissions. Your change was reversed.") + " " + err.message;
                } finally {
                    checkboxes.forEach((box) => { box.disabled = false; });
                }
            });
        });

        tbody.querySelectorAll(".admin-remove-operator-btn").forEach((button) => {
            button.addEventListener("click", async (event) => {
                const row = event.target.closest("tr");
                if (!confirm(adminText("admin.operator.removeConfirm", "Remove this operator's admin access?"))) return;
                button.disabled = true;
                try {
                    await authedRequest("/admin/operators/" + encodeURIComponent(row.dataset.id), { method: "DELETE" });
                    const status = document.getElementById("operator-status");
                    if (status) status.textContent = adminText("admin.operator.removed", "Operator access removed.");
                    await loadOperators(me);
                } catch (err) {
                    button.disabled = false;
                    alert(err.message);
                }
            });
        });
    }

    async function onOperatorFormSubmit(event, me) {
        event.preventDefault();
        const form = event.target;
        clearFormError(form);
        const submit = form.querySelector('button[type="submit"]');
        const status = document.getElementById("operator-status");
        const payload = {
            name: [document.getElementById("operator-first-name").value.trim(), document.getElementById("operator-last-name").value.trim()].filter(Boolean).join(" "),
            email: document.getElementById("operator-email").value.trim(),
            password: document.getElementById("operator-password").value,
            permissions: {
                manage_products: document.getElementById("operator-perm-manage-products").checked,
                manage_orders: document.getElementById("operator-perm-manage-orders").checked,
                manage_reports: document.getElementById("operator-perm-manage-reports").checked,
                manage_suppliers: document.getElementById("operator-perm-manage-suppliers").checked
            }
        };
        submit.disabled = true;
        submit.textContent = adminText("admin.operator.creating", "Creating operator…");
        try {
            await authedRequest("/admin/operators", { method: "POST", body: JSON.stringify(payload) });
            form.reset();
            if (status) status.textContent = adminText("admin.operator.created", "Operator account created.");
            await loadOperators(me);
        } catch (err) {
            showFormError(form, err.message);
        } finally {
            submit.disabled = false;
            submit.textContent = adminText("admin.operator.addButton", "Add Operator");
        }
    }

    document.addEventListener("DOMContentLoaded", init);
})();
