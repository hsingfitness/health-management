/* =========================================================
   Health Management — Guest/Member Assessment
   Submits the assessment form to the FastAPI backend and
   renders the rule-based wellness report inline.
========================================================= */

function showAssessmentError(message) {
    const box = document.getElementById("assessment-error");
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
}

function clearAssessmentError() {
    const box = document.getElementById("assessment-error");
    if (box) box.hidden = true;
}

function renderAssessmentResult(report) {
    const panel = document.getElementById("assessment-result");
    if (!panel) return;

    const riskLabels = {
        zh: { "Not assessed": "未评估", "Potential warning terms detected": "检测到可能的警示关键词", "Symptoms warrant review": "症状描述提示需要进一步评估" },
        ja: { "Not assessed": "未評価", "Potential warning terms detected": "注意が必要なキーワードを検出", "Symptoms warrant review": "症状の内容について確認が必要です" },
        ko: { "Not assessed": "평가되지 않음", "Potential warning terms detected": "주의가 필요한 키워드가 감지됨", "Symptoms warrant review": "증상 내용에 대한 추가 검토가 필요함" }
    };
    let language = "en";
    try { language = window.localStorage.getItem("hm_lang") || "en"; } catch (err) {}
    document.getElementById("result-risk-level").textContent =
        (riskLabels[language] && riskLabels[language][report.risk_level]) || report.risk_level;
    document.getElementById("result-summary").textContent = report.summary;
    document.getElementById("result-disclaimer").textContent = report.disclaimer;

    const created = document.getElementById("result-created-at");
    if (created) {
        const date = report.created_at ? new Date(report.created_at) : new Date();
        created.textContent = "Generated " + date.toLocaleString();
    }

    const tierNote = document.getElementById("result-tier-note");
    if (tierNote) {
        tierNote.textContent =
            report.tier === "customized"
                ? "Expanded one-off wellness summary from your paid plan. Not a medical diagnosis."
                : "Generated from what you described. Not a medical diagnosis.";
    }

    const coverageList = document.getElementById("result-information-coverage");
    if (coverageList) {
        coverageList.replaceChildren();
        (Array.isArray(report.information_coverage) ? report.information_coverage : []).forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            coverageList.appendChild(li);
        });
    }

    const list = document.getElementById("result-recommendations");
    list.innerHTML = "";
    report.recommendations.forEach((tip) => {
        const li = document.createElement("li");
        li.textContent = tip;
        list.appendChild(li);
    });

    panel.hidden = false;
    const reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start"
    });
}

function initAssessmentForm() {
    const counterTarget = document.getElementById("symptom-details");
    const counterLabel = document.getElementById("symptom-details-count");
    if (counterTarget && counterLabel) {
        const updateCounter = () => {
            counterLabel.textContent = counterTarget.value.length + " / 4000 characters";
        };
        counterTarget.addEventListener("input", updateCounter);
        updateCounter();
    }

    const printButton = document.getElementById("print-assessment-result");
    if (printButton) {
        printButton.addEventListener("click", () => window.print());
    }

    const form = document.getElementById("assessment-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearAssessmentError();

        const symptomDetails = form.symptom_details.value.trim();
        if (!symptomDetails) {
            showAssessmentError("Please describe the information you want reviewed before requesting a wellness summary.");
            return;
        }

        const btn = document.getElementById("analysis-submit-btn");
        const originalLabel = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = "Checking access…";

        if (typeof window.checkAssessmentAccess === "function") {
            let canProceed;
            try {
                canProceed = await window.checkAssessmentAccess(form);
            } catch (err) {
                canProceed = false;
            }
            if (!canProceed) {
                // checkAssessmentAccess already handled it: either the page
                // is navigating away (login/checkout), or it showed an error.
                btn.disabled = false;
                btn.innerHTML = originalLabel;
                return;
            }
        }

        btn.textContent = "Preparing summary…";

        try {
            // Fail closed if the backend has not yet deployed the full structured intake schema.
            const capabilityResponse = await fetch(API_BASE + "/reports/intake-version");
            if (!capabilityResponse.ok) {
                throw new Error("The secure health intake service is still being updated. No information was submitted. Please try again later.");
            }
            const capability = await capabilityResponse.json();
            if (capability.version !== 2 || capability.delivery !== "ephemeral-local-relay") {
                throw new Error("The secure health intake service is not ready for this form version. No information was submitted.");
            }

            const response = await fetch(API_BASE + "/reports/generate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(typeof getToken === "function" && getToken() ? { Authorization: `Bearer ${getToken()}` } : {})
                },
                body: JSON.stringify({
                    age: form.age.value ? Number(form.age.value) : null,
                    height_cm: form.height_cm.value ? Number(form.height_cm.value) : null,
                    weight_kg: form.weight_kg.value ? Number(form.weight_kg.value) : null,
                    symptom_details: symptomDetails,
                    medical_history: form.medical_history.value.trim(),
                    surgery_history: form.surgery_history.value.trim(),
                    allergies: form.allergies.value.trim(),
                    medications: form.medications.value.trim(),
                    breakfast: form.breakfast.value.trim(),
                    lunch: form.lunch.value.trim(),
                    dinner: form.dinner.value.trim(),
                    sleep: form.sleep.value.trim(),
                    exercise: form.exercise.value.trim(),
                    stress: form.stress.value.trim(),
                    measurements: form.measurements.value.trim(),
                    health_goals: form.health_goals.value.trim(),
                    consent: !!form.consent.checked,
                    consent_version: "health-review-2026-12-06-v1"
                })
            });

            let data = null;
            try {
                data = await response.json();
            } catch (e) {
                /* no JSON body */
            }

            if (!response.ok) {
                throw new Error((data && data.detail) || "We could not prepare the wellness summary. Please try again later.");
            }

            renderAssessmentResult(data);
        } catch (err) {
            const message =
                err.message === "Failed to fetch"
                    ? "Can't reach the submission service right now. Please try again later."
                    : err.message;
            showAssessmentError(message);
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalLabel;
        }
    });
}

async function initAssessmentCapacityNotice() {
    const notice = document.getElementById("intake-capacity-notice");
    const button = document.getElementById("analysis-submit-btn");
    if (!notice || !button || typeof API_BASE === "undefined") return;

    try {
        const response = await fetch(API_BASE + "/reports/capacity", { cache: "no-store" });
        if (!response.ok) throw new Error("Capacity status unavailable");
        const capacity = await response.json();
        if (!capacity.available) {
            notice.textContent = capacity.accepting
                ? "Today's customer capacity has been reached. Please return tomorrow."
                : "New submissions are temporarily paused. Please check again later.";
            notice.hidden = false;
            notice.setAttribute("data-capacity-closed", "true");
            button.disabled = true;
            button.setAttribute("aria-disabled", "true");
        } else {
            notice.textContent = capacity.remaining + " customer place(s) currently available today. Availability is confirmed again when you submit.";
            notice.hidden = false;
            notice.setAttribute("data-capacity-closed", "false");
        }
    } catch (_) {
        notice.textContent = "Today's availability will be confirmed securely when you submit.";
        notice.hidden = false;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    initAssessmentCapacityNotice();
    initAssessmentForm();
});
