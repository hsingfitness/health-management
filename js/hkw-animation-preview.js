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

  const sceneSets = {
    "food-safety": [
      ["A picnic plan",6500,"Mia: “Picnic day! What do we need before we pack?” Max: “Food, a blanket…and a plan to keep everything safe!”"],
      ["Clean hands",7000,"Clean hands, surfaces and utensils help stop germs spreading. Wash with soap and clean running water."],
      ["Keep foods apart",7000,"Keep raw foods separate from ready-to-eat foods. Use clean, separate containers and utensils."],
      ["Keep food cool",7500,"Use an insulated cooler and cold packs when needed. Follow food labels and trusted food-safety advice."],
      ["Store promptly",7000,"Do not taste food to check whether it is safe. Ask an adult. Clean. Separate. Temperature. Storage."]
    ],
    "oral-health": [
      ["Meet Captain Tooth",6500,"A friendly tooth mascot helps Sam learn why a healthy mouth matters for eating, speaking and smiling."],
      ["The plaque visitors",7000,"Plaque is a sticky film. Bacteria in plaque use sugars and make acids that can harm tooth enamel."],
      ["Gentle brushing",7000,"Brush gently in the morning and before bed. Follow the age guidance on fluoride toothpaste."],
      ["Everyday choices",7500,"Water is a good everyday drink. Frequent sugary snacks and drinks can increase the chance of tooth decay."],
      ["Dental teamwork",7000,"Tell a trusted adult about tooth pain or gums that often bleed. Dental professionals can help."]
    ],
    "body-systems": [
      ["Meet the team",6500,"Many body systems work together. Each has a different job, and all help keep you alive and active."],
      ["Breathing and transport",7000,"The lungs move oxygen into blood and remove carbon dioxide. The heart pumps blood around the body."],
      ["The digestive journey",7000,"Digestion breaks food down. Nutrients are absorbed mainly in the small intestine."],
      ["Kidneys and urine",7500,"The kidneys filter blood, help balance water and salts, and make urine."],
      ["A healthy team",7000,"Your body already processes nutrients and removes waste. Everyday care supports normal body functions."]
    ],
    "fitness": [
      ["Choose your adventure",6500,"Movement can look different for different people. Choose activity that is safe, enjoyable and works for your body."],
      ["Warm up gently",7000,"Start gently and gradually get ready. Check your space and follow adult guidance."],
      ["Try strength and balance",7000,"Movement can build strength, balance and coordination. Activities can be adapted."],
      ["Notice body signals",7500,"If you feel dizzy, unwell, unusually breathless or in pain, stop and tell a trusted adult."],
      ["Rest is part of movement",7000,"Rest and sleep help your body recover. There is no need to compete or compare bodies."]
    ],
    "nutrition": [
      ["Plan a lunchbox",6500,"Choose a variety of foods your family enjoys. Different foods provide different nutrients."],
      ["Nutrients have different jobs",7000,"Carbohydrates are one energy source. Protein helps build and repair tissues. Fats support cells."],
      ["Build a colourful plate",7000,"A varied eating pattern can include vegetables, fruit, grains, protein foods and suitable alternatives."],
      ["Water helps the body",7500,"Water helps regulate body temperature and transport substances around the body."],
      ["Food is for everyone",7000,"Never pressure someone to eat or share food when allergies are unknown. Ask a trusted adult."]
    ]
  };
  const scenes = sceneSets[frame.dataset.topic || "food-safety"] || sceneSets["food-safety"];
  const total = scenes.reduce((sum, scene) => sum + scene[1], 0);
  progress.max = total / 1000;
  let elapsed = 0, startedAt = 0, timer = null, playing = false;

  function formatTime(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }
  function render() {
    let remainder = elapsed, index = scenes.length - 1;
    for (let i = 0; i < scenes.length; i += 1) {
      if (remainder < scenes[i][1]) { index = i; break; }
      remainder -= scenes[i][1];
    }
    frame.dataset.scene = String(index);
    counter.textContent = "SCENE " + (index + 1) + " OF " + scenes.length;
    title.textContent = scenes[index][0];
    line.textContent = scenes[index][2];
    progress.value = Math.min(total / 1000, elapsed / 1000);
    status.textContent = formatTime(elapsed) + " / " + formatTime(total);
  }
  function stopTimer() { if (timer !== null) window.clearInterval(timer); timer = null; }
  function pause() {
    if (!playing) return;
    elapsed = Math.min(total, elapsed + (Date.now() - startedAt));
    playing = false; stopTimer();
    playButton.textContent = elapsed >= total ? "Play again" : "Resume";
    render();
  }
  function tick() {
    elapsed = Math.min(total, elapsed + (Date.now() - startedAt));
    startedAt = Date.now(); render();
    if (elapsed >= total) { playing = false; stopTimer(); playButton.textContent = "Play again"; }
  }
  function play() {
    if (playing) { pause(); return; }
    if (elapsed >= total) elapsed = 0;
    playing = true; startedAt = Date.now(); playButton.textContent = "Pause";
    render(); timer = window.setInterval(tick, 120);
  }
  function replay() {
    stopTimer(); playing = false; elapsed = 0;
    playButton.textContent = "Play preview"; render();
  }
  playButton.addEventListener("click", play);
  replayButton.addEventListener("click", replay);
  render();
}());
