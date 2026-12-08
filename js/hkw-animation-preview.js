(function () {
  "use strict";
  const frame = document.getElementById("animation-frame");
  const playButton = document.getElementById("play-toggle");
  const replayButton = document.getElementById("replay");
  const progress = document.getElementById("preview-progress");
  const status = document.getElementById("player-status");
  const counter = document.getElementById("scene-counter");
  const title = document.getElementById("scene-title");
  const line = document.getElementById("scene-line");
  if (!frame || !playButton || !replayButton || !progress || !status || !counter || !title || !line) return;

  const scenes = [
    { title: "A picnic plan", duration: 6500, text: "Mia: “Picnic day! What do we need before we pack?” Max: “Food, a blanket…and a plan to keep everything safe!”" },
    { title: "Clean hands", duration: 7000, text: "Clean hands, surfaces and utensils help stop germs spreading. Wash with soap and clean running water." },
    { title: "Keep foods apart", duration: 7000, text: "Keep raw foods separate from ready-to-eat foods. Use clean, separate containers and utensils." },
    { title: "Keep food cool", duration: 7500, text: "Use an insulated cooler and cold packs when needed. Follow food labels and trusted food-safety advice." },
    { title: "Store promptly", duration: 7000, text: "Do not taste food to check whether it is safe. Ask an adult. Clean. Separate. Temperature. Storage." }
  ];
  const total = scenes.reduce((sum, scene) => sum + scene.duration, 0);
  let elapsed = 0;
  let startedAt = 0;
  let timer = null;
  let playing = false;

  function formatTime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }

  function render() {
    let remainder = elapsed;
    let index = scenes.length - 1;
    for (let i = 0; i < scenes.length; i += 1) {
      if (remainder < scenes[i].duration) { index = i; break; }
      remainder -= scenes[i].duration;
    }
    const scene = scenes[index];
    frame.dataset.scene = String(index);
    counter.textContent = "SCENE " + (index + 1) + " OF " + scenes.length;
    title.textContent = scene.title;
    line.textContent = scene.text;
    progress.value = Math.min(total / 1000, elapsed / 1000);
    status.textContent = formatTime(elapsed) + " / " + formatTime(total);
  }

  function stopTimer() {
    if (timer !== null) window.clearInterval(timer);
    timer = null;
  }

  function pause() {
    if (!playing) return;
    elapsed = Math.min(total, elapsed + (Date.now() - startedAt));
    playing = false;
    stopTimer();
    playButton.textContent = elapsed >= total ? "Play again" : "Resume";
    render();
  }

  function tick() {
    elapsed = Math.min(total, elapsed + (Date.now() - startedAt));
    startedAt = Date.now();
    render();
    if (elapsed >= total) {
      playing = false;
      stopTimer();
      playButton.textContent = "Play again";
    }
  }

  function play() {
    if (playing) { pause(); playButton.textContent = "Resume"; return; }
    if (elapsed >= total) elapsed = 0;
    playing = true;
    startedAt = Date.now();
    playButton.textContent = "Pause";
    render();
    timer = window.setInterval(tick, 120);
  }

  function replay() {
    stopTimer();
    playing = false;
    elapsed = 0;
    playButton.textContent = "Play preview";
    render();
  }

  playButton.addEventListener("click", play);
  replayButton.addEventListener("click", replay);
  render();
}());
