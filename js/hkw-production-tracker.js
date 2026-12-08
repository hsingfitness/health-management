(function () {
  "use strict";

  const STORAGE_KEY = "hkw_production_tracker_v1";

  function initProductionTracker() {
    const root = document.querySelector("[data-hkw-production-tracker]");
    if (!root) return;

    const items = Array.from(document.querySelectorAll(".tracker-checks li"));
    const progress = root.querySelector("[data-tracker-progress]");
    const count = root.querySelector("[data-tracker-count]");
    const status = root.querySelector("[data-tracker-status]");
    const resetButton = root.querySelector("[data-tracker-reset]");
    if (!items.length || !progress || !count || !status || !resetButton) return;

    const controls = [];
    const completed = new Set();
    let storageAvailable = true;

    function fingerprint(value) {
      let hash = 2166136261;
      for (let index = 0; index < value.length; index += 1) {
        hash ^= value.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
      }
      return (hash >>> 0).toString(36);
    }

    function createTaskId(item) {
      const card = item.closest(".tracker-card");
      const cardTitle = card && card.querySelector("h3");
      const heading = cardTitle ? cardTitle.textContent.trim() : "Shared production tasks";
      const taskText = item.textContent.replace(/\s+/g, " ").trim();
      return "task-" + fingerprint(heading + "|" + taskText);
    }

    function readStoredTasks() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((id) => typeof id === "string" && /^task-[a-z0-9]+$/.test(id));
      } catch (error) {
        storageAvailable = false;
        return [];
      }
    }

    function saveStoredTasks() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(completed)));
        storageAvailable = true;
      } catch (error) {
        storageAvailable = false;
      }
      updateStatus();
    }

    function updateStatus() {
      status.textContent = storageAvailable
        ? "Progress is saved only in this browser on this device. It is not sent to a server."
        : "Browser storage is unavailable. Your checklist still works until this page is closed or reloaded.";
    }

    function updateProgress() {
      const done = controls.filter((control) => control.input.checked).length;
      const total = controls.length;
      progress.max = Math.max(total, 1);
      progress.value = done;
      count.textContent = done + " of " + total + " tasks complete";
      progress.setAttribute("aria-valuetext", done + " of " + total + " production tasks complete");
    }

    function applyCompletedTasks(taskIds) {
      completed.clear();
      const validIds = new Set(controls.map((control) => control.id));
      taskIds.forEach((id) => {
        if (validIds.has(id)) completed.add(id);
      });
      controls.forEach((control) => {
        control.input.checked = completed.has(control.id);
      });
      updateProgress();
    }

    function resetChecklist() {
      if (!window.confirm("Reset all production checklist items on this device?")) return;
      applyCompletedTasks([]);
      saveStoredTasks();
      count.focus?.();
    }

    items.forEach((item) => {
      const id = createTaskId(item);
      const text = item.textContent.replace(/\s+/g, " ").trim();
      const label = document.createElement("label");
      const input = document.createElement("input");
      const textNode = document.createElement("span");

      label.className = "tracker-task-label";
      input.type = "checkbox";
      input.dataset.productionTask = id;
      input.setAttribute("aria-label", "Mark complete: " + text);
      textNode.textContent = text;
      label.append(input, textNode);
      item.replaceChildren(label);

      const control = { id, input };
      controls.push(control);
      input.addEventListener("change", function () {
        if (input.checked) completed.add(id);
        else completed.delete(id);
        updateProgress();
        saveStoredTasks();
      });
    });

    applyCompletedTasks(readStoredTasks());
    updateStatus();
    resetButton.addEventListener("click", resetChecklist);

    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      let incoming = [];
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) {
            incoming = parsed.filter((id) => typeof id === "string" && /^task-[a-z0-9]+$/.test(id));
          }
        } catch (error) {
          incoming = [];
        }
      }
      applyCompletedTasks(incoming);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initProductionTracker, { once: true });
  } else {
    initProductionTracker();
  }
}());
