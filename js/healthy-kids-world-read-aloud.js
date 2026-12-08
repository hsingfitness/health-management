(function () {
  "use strict";

  function initReadAloud() {
    const article = document.querySelector("main .ebook-wrap");
    if (!article) return;

    const sections = Array.from(article.querySelectorAll(".chapter, .ebook-activity, .ebook-quiz"));
    if (!sections.length) return;

    const panel = document.createElement("section");
    panel.className = "read-aloud-panel";
    panel.setAttribute("aria-labelledby", "read-aloud-title");
    panel.innerHTML = [
      '<h2 id="read-aloud-title">Listen to this e-book</h2>',
      '<p class="read-aloud-help">Listen one section at a time. Playback starts only when you press Play. You can move between sections and adjust the reading speed.</p>',
      '<div class="read-aloud-actions">',
      '<button type="button" class="button button-primary" data-action="play">▶ Play from start</button>',
      '<button type="button" class="button button-outline" data-action="previous" disabled>Previous section</button>',
      '<button type="button" class="button button-outline" data-action="pause" disabled>Pause</button>',
      '<button type="button" class="button button-outline" data-action="resume" disabled>Resume</button>',
      '<button type="button" class="button button-outline" data-action="next" disabled>Next section</button>',
      '<button type="button" class="button button-outline" data-action="stop" disabled>Stop</button>',
      '</div>',
      '<div class="read-aloud-speed"><label for="read-aloud-rate">Reading speed</label><select id="read-aloud-rate" data-action="rate"><option value="0.75">Slower (0.75×)</option><option value="1" selected>Normal (1×)</option><option value="1.25">Faster (1.25×)</option><option value="1.5">Fast (1.5×)</option></select></div>',
      '<progress class="read-aloud-progress" max="' + sections.length + '" value="0" aria-label="E-book reading progress"></progress>',
      '<p class="read-aloud-status" role="status" aria-live="polite">Ready when you are.</p>'
    ].join("");

    const style = document.createElement("style");
    style.textContent = [
      ".read-aloud-panel{margin:1.5rem 0;padding:1.25rem;border:1px solid #cfe2dc;border-radius:16px;background:#f5fbf8}",
      ".read-aloud-panel h2{margin:.1rem 0 .5rem;font-size:1.3rem}",
      ".read-aloud-help,.read-aloud-status{line-height:1.6}",
      ".read-aloud-actions{display:flex;flex-wrap:wrap;gap:.6rem;margin:.8rem 0}",
      ".read-aloud-actions button,.read-aloud-speed select{min-height:44px}",
      ".read-aloud-actions button:disabled{opacity:.55;cursor:not-allowed}",
      ".read-aloud-speed{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem;margin:.7rem 0}",
      ".read-aloud-speed select{padding:.4rem .65rem;border:1px solid #82918b;border-radius:8px;background:#fff;font:inherit}",
      ".read-aloud-progress{display:block;width:100%;height:.8rem;margin:.8rem 0;accent-color:#087f70}",
      ".read-aloud-actions button:focus-visible,.read-aloud-speed select:focus-visible{outline:3px solid #155eef;outline-offset:3px}",
      "@media print{.read-aloud-panel{display:none!important}}"
    ].join("");
    document.head.appendChild(style);
    article.insertBefore(panel, article.querySelector(".ebook-nav") || article.firstChild);

    const printButton = document.querySelector("[data-action='print-book']");
    if (printButton && typeof window.print === "function") {
      printButton.addEventListener("click", function () {
        window.print();
      });
    }

    const status = panel.querySelector(".read-aloud-status");
    const progress = panel.querySelector(".read-aloud-progress");
    const playButton = panel.querySelector('[data-action="play"]');
    const previousButton = panel.querySelector('[data-action="previous"]');
    const pauseButton = panel.querySelector('[data-action="pause"]');
    const resumeButton = panel.querySelector('[data-action="resume"]');
    const nextButton = panel.querySelector('[data-action="next"]');
    const stopButton = panel.querySelector('[data-action="stop"]');
    const rateSelect = panel.querySelector('[data-action="rate"]');
    const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

    if (!supported) {
      [playButton, previousButton, pauseButton, resumeButton, nextButton, stopButton, rateSelect].forEach((control) => {
        control.disabled = true;
      });
      status.textContent = "Read-aloud is not available in this browser. Try your device's built-in accessibility or spoken-content feature.";
      return;
    }

    let currentIndex = 0;
    let active = false;
    let paused = false;
    let playbackToken = 0;
    let readingRate = 1;

    function sectionHeading(index) {
      const heading = sections[index].querySelector("h2");
      return heading ? heading.textContent.trim() : "Section " + (index + 1);
    }

    function updateControls() {
      playButton.disabled = active;
      playButton.textContent = currentIndex > 0 && currentIndex < sections.length ? "▶ Play selected section" : "▶ Play from start";
      previousButton.disabled = currentIndex <= 0;
      pauseButton.disabled = !active || paused;
      resumeButton.disabled = !active || !paused;
      nextButton.disabled = currentIndex >= sections.length - 1;
      stopButton.disabled = !active;
      progress.value = active ? currentIndex + 1 : currentIndex;
    }

    function speakSection(token) {
      if (token !== playbackToken || !active || currentIndex >= sections.length) return;
      const section = sections[currentIndex];
      const headingText = sectionHeading(currentIndex);
      const text = section.innerText.replace(/\s+/g, " ").trim();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.rate = readingRate;
      utterance.onstart = function () {
        if (token !== playbackToken) return;
        status.textContent = "Reading section " + (currentIndex + 1) + " of " + sections.length + ": " + headingText;
      };
      utterance.onend = function () {
        if (token !== playbackToken || !active) return;
        currentIndex += 1;
        if (currentIndex >= sections.length) {
          active = false;
          paused = false;
          progress.value = sections.length;
          status.textContent = "You have reached the end of the e-book.";
          updateControls();
          return;
        }
        updateControls();
        speakSection(token);
      };
      utterance.onerror = function (event) {
        if (token !== playbackToken) return;
        active = false;
        paused = false;
        updateControls();
        status.textContent = event.error === "canceled" ? "Playback stopped." : "The device could not read this section aloud. You can try again or use your device's spoken-content feature.";
      };
      window.speechSynthesis.speak(utterance);
    }

    function startAt(index) {
      playbackToken += 1;
      window.speechSynthesis.cancel();
      currentIndex = Math.max(0, Math.min(index, sections.length - 1));
      active = true;
      paused = false;
      updateControls();
      speakSection(playbackToken);
    }

    playButton.addEventListener("click", function () {
      startAt(currentIndex >= sections.length ? 0 : currentIndex);
    });

    previousButton.addEventListener("click", function () {
      if (currentIndex <= 0) return;
      const wasActive = active;
      const wasPaused = paused;
      if (wasActive || wasPaused) {
        startAt(currentIndex - 1);
      } else {
        currentIndex -= 1;
        updateControls();
        status.textContent = "Selected section " + (currentIndex + 1) + " of " + sections.length + ": " + sectionHeading(currentIndex) + ". Press Play to listen.";
      }
    });

    nextButton.addEventListener("click", function () {
      if (currentIndex >= sections.length - 1) return;
      const wasActive = active;
      if (wasActive) {
        startAt(currentIndex + 1);
      } else {
        currentIndex += 1;
        updateControls();
        status.textContent = "Selected section " + (currentIndex + 1) + " of " + sections.length + ": " + sectionHeading(currentIndex) + ". Press Play to listen.";
      }
    });

    pauseButton.addEventListener("click", function () {
      window.speechSynthesis.pause();
      paused = true;
      updateControls();
      status.textContent = "Playback paused.";
    });

    resumeButton.addEventListener("click", function () {
      window.speechSynthesis.resume();
      paused = false;
      updateControls();
      status.textContent = "Playback resumed.";
    });

    stopButton.addEventListener("click", function () {
      playbackToken += 1;
      active = false;
      paused = false;
      window.speechSynthesis.cancel();
      updateControls();
      status.textContent = "Playback stopped.";
    });

    rateSelect.addEventListener("change", function () {
      const selectedRate = Number(rateSelect.value);
      if ([0.75, 1, 1.25, 1.5].includes(selectedRate)) {
        readingRate = selectedRate;
        status.textContent = "Reading speed set to " + selectedRate + "×. The change applies to the next section.";
      }
    });

    window.addEventListener("pagehide", function () {
      playbackToken += 1;
      window.speechSynthesis.cancel();
    });

    updateControls();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReadAloud, { once: true });
  } else {
    initReadAloud();
  }
}());
