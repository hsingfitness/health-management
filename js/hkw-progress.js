(function () {
  "use strict";

  var topics = [
    { id: "food-safety", title: "Food Preservation & Safety Control", href: "healthy-kids-world-food-safety.html" },
    { id: "oral-healthcare", title: "Oral Healthcare", href: "healthy-kids-world-oral-healthcare.html" },
    { id: "internal-detoxification", title: "Internal Detoxification", href: "healthy-kids-world-internal-detoxification.html" },
    { id: "fitness", title: "Fitness", href: "healthy-kids-world-fitness.html" },
    { id: "nutrition", title: "Nutrition", href: "healthy-kids-world-nutrition.html" }
  ];
  var storageKey = "hkw.learning-progress.v1";
  var pageName = window.location.pathname.split("/").pop() || "";
  var currentTopic = topics.find(function (topic) { return topic.href === pageName; });

  function readProgress() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function writeProgress(progress) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(progress));
      return true;
    } catch (error) {
      return false;
    }
  }

  function completedCount(progress, topicId, lessonCount) {
    return Array.isArray(progress[topicId])
      ? progress[topicId].filter(function (value) { return Number.isInteger(value) && value >= 0 && value < lessonCount; }).length
      : 0;
  }

  function makeActionButton(label, className, onClick) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function addStyles() {
    if (document.getElementById("hkw-progress-styles")) return;
    var style = document.createElement("style");
    style.id = "hkw-progress-styles";
    style.textContent = ".hkw-progress-panel{margin:1.25rem 0 2rem;padding:1rem 1.2rem;border:1px solid #cfe3dc;border-radius:14px;background:#f4faf7}.hkw-progress-track{height:10px;overflow:hidden;border-radius:99px;background:#e1ebe7}.hkw-progress-fill{height:100%;border-radius:99px;background:#087f70;transition:width .2s ease}.hkw-lesson-progress{display:flex;gap:.55rem;align-items:flex-start;margin-top:.9rem;font-weight:600;font-size:.92rem;cursor:pointer}.hkw-lesson-progress input{margin-top:.2rem;min-width:1rem;min-height:1rem}.hkw-overview-progress{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:.8rem;margin:1rem 0 2rem}.hkw-overview-progress article{padding:1rem;border:1px solid #dce9e5;border-radius:12px;background:#fff}.hkw-overview-progress a{color:#086b5d;font-weight:700}.hkw-progress-muted{color:#52615d;font-size:.9rem}.hkw-progress-actions{display:flex;flex-wrap:wrap;gap:.65rem;margin:.8rem 0 1.2rem}.hkw-progress-reset{border:1px solid #9aaba5;border-radius:999px;padding:.55rem .9rem;background:#fff;color:#33443e;font:inherit;font-size:.9rem;font-weight:700;cursor:pointer}.hkw-progress-reset:hover,.hkw-progress-reset:focus-visible{background:#edf5f1;outline:2px solid #087f70;outline-offset:2px}";
    document.head.appendChild(style);
  }

  function renderOverview() {
    var container = document.getElementById("hkw-overview-progress");
    if (!container) return;
    var progress = readProgress();
    var parent = container.parentNode;
    var previousActions = parent.querySelector(".hkw-progress-actions");
    var previousStatus = parent.querySelector("[data-hkw-reset-status]");
    if (previousActions) previousActions.remove();
    if (previousStatus) previousStatus.remove();
    container.textContent = "";
    topics.forEach(function (topic) {
      var count = completedCount(progress, topic.id, 4);
      var card = document.createElement("article");
      var heading = document.createElement("h3");
      heading.textContent = topic.title;
      var summary = document.createElement("p");
      summary.className = "hkw-progress-muted";
      summary.textContent = count + " of 4 lessons completed";
      var track = document.createElement("div");
      track.className = "hkw-progress-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", topic.title + " progress");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "4");
      track.setAttribute("aria-valuenow", String(count));
      var fill = document.createElement("div");
      fill.className = "hkw-progress-fill";
      fill.style.width = (count * 25) + "%";
      track.appendChild(fill);
      var link = document.createElement("a");
      link.href = topic.href;
      link.textContent = count === 4 ? "Review topic" : "Continue learning";
      card.appendChild(heading);
      card.appendChild(summary);
      card.appendChild(track);
      card.appendChild(link);
      container.appendChild(card);
    });
    var actions = document.createElement("div");
    actions.className = "hkw-progress-actions";
    var status = document.createElement("p");
    status.className = "hkw-progress-muted";
    status.setAttribute("role", "status");
    var resetAll = makeActionButton("Reset all progress", "hkw-progress-reset", function () {
      if (!window.confirm("Clear all Healthy Kids World lesson progress saved in this browser?")) return;
      if (!writeProgress({})) {
        status.textContent = "Progress could not be cleared in this browser.";
        return;
      }
      renderOverview();
      var updatedStatus = container.parentNode.querySelector("[data-hkw-reset-status]");
      if (updatedStatus) updatedStatus.textContent = "All Healthy Kids World progress has been cleared on this device.";
    });
    status.setAttribute("data-hkw-reset-status", "");
    actions.appendChild(resetAll);
    container.parentNode.insertBefore(actions, container.nextSibling);
    container.parentNode.insertBefore(status, actions.nextSibling);
  }

  function renderTopic() {
    if (!currentTopic) return;
    var cards = Array.prototype.slice.call(document.querySelectorAll(".lesson-card"));
    if (!cards.length) return;
    var progress = readProgress();
    var completed = Array.isArray(progress[currentTopic.id]) ? progress[currentTopic.id] : [];
    var panel = document.createElement("section");
    panel.className = "hkw-progress-panel";
    panel.setAttribute("aria-label", "Your lesson progress");
    var heading = document.createElement("strong");
    heading.textContent = "Your progress";
    var summary = document.createElement("p");
    summary.className = "hkw-progress-muted";
    summary.id = "hkw-topic-progress-summary";
    var track = document.createElement("div");
    track.className = "hkw-progress-track";
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", "Lessons completed");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", String(cards.length));
    track.setAttribute("aria-valuenow", String(completedCount(progress, currentTopic.id, cards.length)));
    var fill = document.createElement("div");
    fill.className = "hkw-progress-fill";
    track.appendChild(fill);
    panel.appendChild(heading);
    panel.appendChild(summary);
    panel.appendChild(track);
    var actions = document.createElement("div");
    actions.className = "hkw-progress-actions";
    var status = document.createElement("p");
    status.className = "hkw-progress-muted";
    status.setAttribute("role", "status");
    var resetTopic = makeActionButton("Reset this topic", "hkw-progress-reset", function () {
      if (!window.confirm("Clear lesson progress for " + currentTopic.title + " on this device?")) return;
      var latest = readProgress();
      delete latest[currentTopic.id];
      if (!writeProgress(latest)) {
        status.textContent = "Progress could not be cleared in this browser.";
        return;
      }
      cards.forEach(function (card) {
        var checkbox = card.querySelector(".hkw-lesson-progress input");
        if (checkbox) checkbox.checked = false;
      });
      refresh();
      status.textContent = "Progress for this topic has been cleared on this device.";
    });
    actions.appendChild(resetTopic);
    panel.appendChild(actions);
    panel.appendChild(status);
    cards[0].parentNode.parentNode.insertBefore(panel, cards[0].parentNode);

    function refresh() {
      var latest = readProgress();
      var count = completedCount(latest, currentTopic.id, cards.length);
      summary.textContent = count + " of " + cards.length + " lessons completed on this device";
      track.setAttribute("aria-valuenow", String(count));
      fill.style.width = (count / cards.length * 100) + "%";
    }

    cards.forEach(function (card, index) {
      var label = document.createElement("label");
      label.className = "hkw-lesson-progress";
      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = completed.indexOf(index) !== -1;
      checkbox.setAttribute("aria-label", "Mark lesson " + (index + 1) + " complete");
      var text = document.createElement("span");
      text.textContent = "Mark this lesson complete";
      checkbox.addEventListener("change", function () {
        var latest = readProgress();
        var values = Array.isArray(latest[currentTopic.id]) ? latest[currentTopic.id].filter(function (value) { return Number.isInteger(value) && value >= 0 && value < cards.length; }) : [];
        if (checkbox.checked && values.indexOf(index) === -1) values.push(index);
        if (!checkbox.checked) values = values.filter(function (value) { return value !== index; });
        latest[currentTopic.id] = values.sort(function (a, b) { return a - b; });
        if (!writeProgress(latest)) {
          checkbox.checked = !checkbox.checked;
          summary.textContent = "Progress could not be saved in this browser. You can still use the lessons without saving.";
          return;
        }
        refresh();
      });
      label.appendChild(checkbox);
      label.appendChild(text);
      card.appendChild(label);
    });
    refresh();
  }

  function init() {
    addStyles();
    if (currentTopic) renderTopic();
    if (document.getElementById("hkw-overview-progress")) renderOverview();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
