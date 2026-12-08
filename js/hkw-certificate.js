(function () {
  "use strict";

  var storageKey = "hkw.learning-progress.v1";
  var topics = [
    { id: "food-safety", title: "Food Preservation & Safety Control" },
    { id: "oral-healthcare", title: "Oral Healthcare" },
    { id: "internal-detoxification", title: "Body Systems & Waste Processing" },
    { id: "fitness", title: "Fitness" },
    { id: "nutrition", title: "Nutrition" }
  ];
  var progressRoot = document.getElementById("hkw-cert-progress");
  var status = document.getElementById("hkw-cert-status");
  var nameInput = document.getElementById("hkw-certificate-name");
  var printButton = document.getElementById("hkw-print-certificate");
  var resetButton = document.getElementById("hkw-reset-progress");
  var certificate = document.getElementById("hkw-certificate");
  var awardName = document.getElementById("hkw-award-name");
  var dateLine = document.getElementById("hkw-certificate-date");

  function readProgress() {
    try {
      var value = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) {
      return null;
    }
  }

  function countLessons(value, topicId) {
    var lessons = Array.isArray(value[topicId]) ? value[topicId] : [];
    return lessons.filter(function (index, position, list) {
      return Number.isInteger(index) && index >= 0 && index < 4 && list.indexOf(index) === position;
    }).length;
  }

  function render() {
    var value = readProgress();
    progressRoot.textContent = "";
    if (value === null) {
      status.textContent = "Browser storage is unavailable. You can still use all learning resources, but progress cannot be verified here.";
      printButton.disabled = true;
      return;
    }
    var total = 0;
    topics.forEach(function (topic) {
      var count = countLessons(value, topic.id);
      total += count;
      var card = document.createElement("article");
      card.className = "hkw-progress-item";
      var heading = document.createElement("h3");
      heading.textContent = topic.title;
      var summary = document.createElement("p");
      summary.className = "hkw-muted";
      summary.textContent = count + " of 4 lessons completed";
      var track = document.createElement("div");
      track.className = "hkw-progress-track";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", topic.title + " completion");
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "4");
      track.setAttribute("aria-valuenow", String(count));
      var fill = document.createElement("div");
      fill.className = "hkw-progress-fill";
      fill.style.width = (count * 25) + "%";
      track.appendChild(fill);
      card.appendChild(heading);
      card.appendChild(summary);
      card.appendChild(track);
      progressRoot.appendChild(card);
    });
    var complete = total === 20;
    status.textContent = total + " of 20 lessons completed. " + (complete ? "Your certificate is ready to print." : (20 - total) + " more lesson checkboxes to complete the learning journey.");
    printButton.disabled = !complete;
    certificate.style.display = complete ? "block" : "none";
  }

  nameInput.addEventListener("input", function () {
    var cleanName = nameInput.value.trim();
    awardName.textContent = cleanName || "Learner";
  });

  printButton.addEventListener("click", function () {
    var value = readProgress();
    if (value === null || topics.reduce(function (sum, topic) { return sum + countLessons(value, topic.id); }, 0) !== 20) {
      render();
      return;
    }
    awardName.textContent = nameInput.value.trim() || "Learner";
    dateLine.textContent = "Completed on " + new Date().toLocaleDateString();
    window.print();
  });

  resetButton.addEventListener("click", function () {
    if (!window.confirm("Reset all five-topic learning progress stored in this browser? This cannot be undone.")) return;
    try {
      window.localStorage.removeItem(storageKey);
      render();
      status.textContent = "All learning progress has been reset on this device.";
    } catch (error) {
      status.textContent = "Progress could not be reset in this browser.";
    }
  });

  window.addEventListener("storage", function (event) {
    if (event.key === storageKey) render();
  });

  render();
}());
