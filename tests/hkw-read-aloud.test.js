const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/healthy-kids-world-read-aloud.js"), "utf8");

class FakeElement {
  constructor(name, text = "") {
    this.tagName = name;
    this.textContent = text;
    this.innerText = text;
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.disabled = false;
    this.value = "1";
    this.className = "";
  }
  setAttribute(name, value) { this.attributes[name] = value; }
  addEventListener(type, callback) { this.listeners[type] = callback; }
  appendChild(child) { this.children.push(child); }
  insertBefore(child) { this.inserted = child; }
  querySelector(selector) {
    if (selector === "h2") return this.heading || null;
    if (selector === ".read-aloud-status") return this.controls.status;
    if (selector === ".read-aloud-progress") return this.controls.progress;
    const action = selector.match(/\[data-action="([^"]+)"\]/);
    return action ? this.controls[action[1]] : null;
  }
}

function createHarness(options = {}) {
  const sectionTexts = options.sectionTexts || ["First chapter text.", "Second chapter text."];
  const sections = sectionTexts.map((text, index) => {
    const section = new FakeElement("section", text);
    section.heading = new FakeElement("h2", "Chapter " + (index + 1));
    return section;
  });
  const article = {
    firstChild: null,
    querySelectorAll: () => sections,
    querySelector: () => null,
    insertBefore(element) { this.panel = element; }
  };
  const panel = new FakeElement("section");
  const controls = {
    play: new FakeElement("button"),
    previous: new FakeElement("button"),
    pause: new FakeElement("button"),
    resume: new FakeElement("button"),
    next: new FakeElement("button"),
    stop: new FakeElement("button"),
    rate: new FakeElement("select"),
    status: new FakeElement("p"),
    progress: new FakeElement("progress")
  };
  controls.rate.value = "1";
  controls.progress.max = sections.length;
  panel.querySelector = (selector) => {
    if (selector === ".read-aloud-status") return controls.status;
    if (selector === ".read-aloud-progress") return controls.progress;
    const match = selector.match(/\[data-action="([^"]+)"\]/);
    return match ? controls[match[1]] : null;
  };
  const utterances = [];
  let printCount = 0;
  const printButton = new FakeElement("button");
  const speechSynthesis = {
    speak(utterance) { utterances.push(utterance); },
    cancel() {},
    pause() {},
    resume() {}
  };
  class FakeUtterance {
    constructor(text) { this.text = text; }
  }
  const window = {
    speechSynthesis,
    SpeechSynthesisUtterance: FakeUtterance,
    addEventListener() {},
    print() { printCount += 1; }
  };
  const document = {
    readyState: "complete",
    head: { appendChild() {} },
    querySelector: (selector) => selector === "main .ebook-wrap" ? article : selector.indexOf("print-book") !== -1 ? printButton : null,
    createElement: (tag) => tag === "section" ? panel : new FakeElement(tag)
  };
  vm.runInNewContext(script, { document, window, Array, Number, Math });
  return { article, panel, controls, sections, utterances, printButton, getPrintCount: () => printCount };
}

test("read-aloud adds accessible playback controls and section progress", () => {
  const h = createHarness();
  assert.ok(h.article.panel);
  assert.equal(h.controls.progress.max, 2);
  assert.equal(h.controls.progress.value, 0);
  assert.equal(h.controls.play.disabled, false);
  assert.equal(h.controls.previous.disabled, true);
  assert.equal(h.controls.pause.disabled, true);
  assert.equal(h.controls.resume.disabled, true);
  assert.equal(h.controls.next.disabled, false);
  assert.match(script, /role="status" aria-live="polite"/);
  assert.match(script, /aria-label="E-book reading progress"/);
});

test("read-aloud plays sections in order and reports progress", () => {
  const h = createHarness();
  h.controls.play.listeners.click();
  assert.equal(h.utterances.length, 1);
  assert.equal(h.utterances[0].text, "First chapter text.");
  h.utterances[0].onstart();
  assert.match(h.controls.status.textContent, /section 1 of 2/i);
  h.utterances[0].onend();
  assert.equal(h.utterances.length, 2);
  assert.equal(h.utterances[1].text, "Second chapter text.");
  h.utterances[1].onend();
  assert.match(h.controls.status.textContent, /end of the e-book/i);
  assert.equal(h.controls.progress.value, 2);
});

test("read-aloud supports selecting a section and starting playback there", () => {
  const h = createHarness();
  h.controls.next.listeners.click();
  assert.match(h.controls.status.textContent, /Selected section 2 of 2/);
  assert.match(h.controls.play.textContent, /selected section/i);
  h.controls.play.listeners.click();
  assert.equal(h.utterances[0].text, "Second chapter text.");
});

test("read-aloud speed applies to newly started sections", () => {
  const h = createHarness();
  h.controls.rate.value = "1.25";
  h.controls.rate.listeners.change();
  assert.match(h.controls.status.textContent, /1.25/);
  h.controls.play.listeners.click();
  assert.equal(h.utterances[0].rate, 1.25);
});

test("read-aloud pause, resume and stop update controls and cancel stale playback", () => {
  const h = createHarness();
  h.controls.play.listeners.click();
  h.controls.pause.listeners.click();
  assert.equal(h.controls.resume.disabled, false);
  h.controls.resume.listeners.click();
  assert.equal(h.controls.pause.disabled, false);
  h.controls.stop.listeners.click();
  assert.match(h.controls.status.textContent, /stopped/i);
  assert.equal(h.controls.stop.disabled, true);
  const old = h.utterances[0];
  old.onend();
  assert.equal(h.utterances.length, 1);
});

test("read-aloud gracefully explains when speech synthesis is unavailable", () => {
  const h = createHarness({ sectionTexts: ["One section."] });
  const unsupportedWindow = { addEventListener() {} };
  const unsupportedDocument = {
    readyState: "complete",
    head: { appendChild() {} },
    querySelector: () => h.article,
    createElement: (tag) => tag === "section" ? h.panel : new FakeElement(tag)
  };
  vm.runInNewContext(script, { document: unsupportedDocument, window: unsupportedWindow, Array, Number, Math });
  assert.match(h.controls.status.textContent, /not available in this browser/i);
  assert.equal(h.controls.play.disabled, true);
});


test("all five Healthy Kids World e-books load the shared read-aloud controls", () => {
  const pages = [
    "healthy-kids-world-ebook-food-safety.html",
    "healthy-kids-world-ebook-oral-health.html",
    "healthy-kids-world-ebook-body-systems.html",
    "healthy-kids-world-ebook-fitness.html",
    "healthy-kids-world-ebook-nutrition.html"
  ];
  pages.forEach((page) => {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    assert.match(html, /js\/healthy-kids-world-read-aloud\.js/);
    assert.match(html, /class="container ebook-wrap"/);
  });
});

test("print action opens the browser print dialog without changing reading progress", () => {
  const h = createHarness();
  h.printButton.listeners.click();
  assert.equal(h.getPrintCount(), 1);
  assert.equal(h.controls.progress.value, 0);
});

test("all five story-based e-books expose a print and save as PDF action", () => {
  const pages = [
    "healthy-kids-world-ebook-food-safety.html",
    "healthy-kids-world-ebook-oral-health.html",
    "healthy-kids-world-ebook-body-systems.html",
    "healthy-kids-world-ebook-fitness.html",
    "healthy-kids-world-ebook-nutrition.html"
  ];
  pages.forEach((file) => {
    const page = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(page, /data-action="print-book"/);
    assert.match(page, /Print \/ Save as PDF/);
    assert.match(page, /select “Print \/ Save as PDF”/);
  });
});
