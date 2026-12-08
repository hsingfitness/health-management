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
      '<p class="read-aloud-help">Use the controls to listen one section at a time. Playback starts only when you press Play.</p>',
      '<div class="read-aloud-actions">',
      '<button type="button" class="button button-primary" data-action="play">▶ Play from start</button>',
      '<button type="button" class="button button-outline" data-action="pause" disabled>Pause</button>',
      '<button type="button" class="button button-outline" data-action="resume" disabled>Resume</button>',
      '<button type="button" class="button button-outline" data-action="stop" disabled>Stop</button>',
      '</div>',
      '<p class="read-aloud-status" role="status" aria-live="polite">Ready when you are.</p>'
    ].join("");

    const style = document.createElement("style");
    style.textContent = [
      ".read-aloud-panel{margin:1.5rem 0;padding:1.25rem;border:1px solid #cfe2dc;border-radius:16px;background:#f5fbf8}",
      ".read-aloud-panel h2{margin:.1rem 0 .5rem;font-size:1.3rem}",
      ".read-aloud-help,.read-aloud-status{line-height:1.6}",
      ".read-aloud-actions{display:flex;flex-wrap:wrap;gap:.6rem;margin:.8rem 0}",
      ".read-aloud-actions button{min-height:44px}",
      ".read-aloud-actions button:disabled{opacity:.55;cursor:not-allowed}",
      "@media print{.read-aloud-panel{display:none!important}}"
    ].join("");
    document.head.appendChild(style);
    article.insertBefore(panel, article.querySelector(".ebook-nav") || article.firstChild);

    const status = panel.querySelector(".read-aloud-status");
    const playButton = panel.querySelector('[data-action="play"]');
    const pauseButton = panel.querySelector('[data-action="pause"]');
    const resumeButton = panel.querySelector('[data-action="resume"]');
    const stopButton = panel.querySelector('[data-action="stop"]');
    const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

    if (!supported) {
      playButton.disabled = true;
      status.textContent = "Read-aloud is not available in this browser. Try your device's built-in accessibility or spoken-content feature.";
      return;
    }

    let currentIndex = 0;
    let active = false;
    let stopped = false;

    function updateControls(isPaused) {
      playButton.disabled = active;
      pauseButton.disabled = !active || isPaused;
      resumeButton.disabled = !active || !isPaused;
      stopButton.disabled = !active;
    }

    function speakNext() {
      if (stopped || currentIndex >= sections.length) {
        active = false;
        updateControls(false);
        status.textContent = stopped ? "Playback stopped." : "You have reached the end of the e-book.";
        return;
      }

      const section = sections[currentIndex];
      const heading = section.querySelector("h2");
      const headingText = heading ? heading.textContent.trim() : "Next section";
      const text = section.innerText.replace(/\s+/g, " ").trim();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onstart = function () {
        status.textContent = "Reading: " + headingText;
      };
      utterance.onend = function () {
        currentIndex += 1;
        speakNext();
      };
      utterance.onerror = function (event) {
        active = false;
        updateControls(false);
        status.textContent = event.error === "canceled" ? "Playback stopped." : "The device could not read this section aloud.";
      };
      window.speechSynthesis.speak(utterance);
    }

    playButton.addEventListener("click", function () {
      window.speechSynthesis.cancel();
      currentIndex = 0;
      stopped = false;
      active = true;
      updateControls(false);
      speakNext();
    });

    pauseButton.addEventListener("click", function () {
      window.speechSynthesis.pause();
      updateControls(true);
      status.textContent = "Playback paused.";
    });

    resumeButton.addEventListener("click", function () {
      window.speechSynthesis.resume();
      updateControls(false);
      status.textContent = "Playback resumed.";
    });

    stopButton.addEventListener("click", function () {
      stopped = true;
      active = false;
      window.speechSynthesis.cancel();
      updateControls(false);
      status.textContent = "Playback stopped.";
    });

    window.addEventListener("pagehide", function () {
      window.speechSynthesis.cancel();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReadAloud, { once: true });
  } else {
    initReadAloud();
  }
})();