const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/hkw-quiz.js"), "utf8");

class FakeElement {
  constructor(id = "") {
    this.id = id;
    this.hidden = false;
    this.disabled = false;
    this.value = "";
    this.textContent = "";
    this.className = "";
    this.children = [];
    this.listeners = {};
    this.classList = {
      remove: () => {},
      toggle: () => {}
    };
  }
  addEventListener(type, callback) { this.listeners[type] = callback; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  focus() { this.focused = true; }
  querySelector(selector) {
    if (selector.includes('input[name="hkw-quiz-answer"]')) {
      return this.children.flatMap(label => label.children || []).find(input => input.type === "radio" && input.checked) || null;
    }
    return null;
  }
  querySelectorAll(selector) {
    if (selector === "input") return this.children.flatMap(label => label.children || []).filter(child => child.type === "radio");
    return [];
  }
}

function createHarness() {
  const ids = [
    "hkw-quiz-start", "hkw-quiz-play", "hkw-quiz-results", "hkw-quiz-topic",
    "hkw-quiz-count", "hkw-quiz-progress", "hkw-quiz-question", "hkw-quiz-options",
    "hkw-quiz-feedback", "hkw-quiz-check", "hkw-quiz-next", "hkw-quiz-back",
    "hkw-quiz-begin", "hkw-quiz-score", "hkw-quiz-message", "hkw-quiz-topic-results",
    "hkw-quiz-review", "hkw-quiz-retry-missed", "hkw-quiz-restart", "hkw-quiz-print"
  ];
  const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id)]));
  elements["hkw-quiz-progress"].value = 0;
  elements["hkw-quiz-feedback"].classList = { remove() {}, toggle() {} };
  let printCount = 0;
  const document = {
    getElementById: id => elements[id] || null,
    createElement: tag => new FakeElement(tag)
  };
  const window = { print() { printCount += 1; } };
  vm.runInNewContext(script, { document, window, Map, Set, Number, String, Error });
  return { elements, getPrintCount: () => printCount };
}

test("quiz start displays the first question before moving keyboard focus", () => {
  const h = createHarness();
  const e = h.elements;
  e["hkw-quiz-begin"].listeners.click();
  assert.equal(e["hkw-quiz-play"].hidden, false);
  assert.equal(e["hkw-quiz-start"].hidden, true);
  assert.equal(e["hkw-quiz-check"].focused, true);
  assert.equal(e["hkw-quiz-back"].hidden, false);
});

test("answering a question advances the completed-question progress", () => {
  const h = createHarness();
  const e = h.elements;
  e["hkw-quiz-begin"].listeners.click();
  const labels = e["hkw-quiz-options"].children;
  const selected = labels[0].children[0];
  selected.checked = true;
  selected.listeners.change();
  e["hkw-quiz-check"].listeners.click();
  assert.equal(e["hkw-quiz-progress"].value, 1);
  assert.equal(e["hkw-quiz-feedback"].hidden, false);
  assert.equal(e["hkw-quiz-next"].hidden, false);
});

test("learners can return to the introduction from a question", () => {
  const h = createHarness();
  const e = h.elements;
  e["hkw-quiz-begin"].listeners.click();
  e["hkw-quiz-back"].listeners.click();
  assert.equal(e["hkw-quiz-start"].hidden, false);
  assert.equal(e["hkw-quiz-play"].hidden, true);
  assert.equal(e["hkw-quiz-begin"].focused, true);
});

test("quiz still contains twenty questions and supports printing results", () => {
  const h = createHarness();
  assert.match(script, /questions\.length!==20/);
  h.elements["hkw-quiz-print"].listeners.click();
  assert.equal(h.getPrintCount(), 1);
});
