/* Daily customer-capacity controls. Super-admin only; backend remains authoritative. */
(function () {
    "use strict";

    async function request(path, options) {
        const headers = Object.assign(
            { "Content-Type": "application/json" },
            options && options.headers ? options.headers : {},
            { Authorization: "Bearer " + getToken() }
        );
        return apiRequest(path, Object.assign({}, options || {}, { headers }));
    }

    function show(id, value) {
        const node = document.getElementById(id);
        if (node) node.textContent = value;
    }

    async function initCapacityPanel() {
        const panel = document.getElementById("daily-capacity-panel");
        if (!panel || typeof getToken !== "function" || !getToken()) return;
        try {
            const me = await request("/auth/me");
            if (me.role !== "super_admin") return;
            panel.hidden = false;

            const form = document.getElementById("daily-capacity-form");
            const limitInput = document.getElementById("daily-capacity-limit");
            const acceptingInput = document.getElementById("daily-capacity-accepting");
            const message = document.getElementById("daily-capacity-message");

            async function refresh() {
                const data = await request("/reports/capacity");
                limitInput.value = data.daily_limit;
                acceptingInput.checked = data.accepting;
                show("daily-capacity-count", data.accepted_today + " accepted");
                show("daily-capacity-remaining", data.remaining + " remaining");
                show("daily-capacity-date", data.date + " · " + data.timezone);
                show("daily-capacity-status", data.available ? "Open for submissions" : (data.accepting ? "Daily capacity reached" : "Submissions paused"));
            }

            await refresh();
            form.addEventListener("submit", async function (event) {
                event.preventDefault();
                message.textContent = "Saving…";
                const button = form.querySelector("button[type='submit']");
                button.disabled = true;
                try {
                    await request("/reports/capacity/settings", {
                        method: "PUT",
                        body: JSON.stringify({
                            daily_limit: Number(limitInput.value),
                            accepting: acceptingInput.checked
                        })
                    });
                    await refresh();
                    message.textContent = "Capacity settings saved.";
                } catch (error) {
                    message.textContent = error.message || "Could not save capacity settings.";
                } finally {
                    button.disabled = false;
                }
            });
        } catch (_) {
            // The main admin dashboard handles authentication and API errors.
        }
    }

    document.addEventListener("DOMContentLoaded", initCapacityPanel);
}());
