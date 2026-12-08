const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const script = fs.readFileSync(path.join(ROOT, "js/hkw-production-tracker.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "healthy-kids-world-production-tracker.html"), "utf8");

function fingerprint(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function taskId(title, text) {
  return "task-" + fingerprint(title + "|" + text);
}

function createHarness(options = {}) {
  const tasks = options.tasks || [
    { title: "Video One", text: "Approve the first storyboard." },
    { title: "Video One", text: "Record the approved narration." }
  ];
  const saved = new Map();
  if (options.storedValue !== undefined && options.storedValue !== null) {
    saved.set("hkw_production_tracker_v1", options.storedValue);
  }

  const events = {};
  const controls = {
    progress: new FakeElement("progress"),
    count: new FakeElement("strong"),
    status: new FakeElement("p"),
    reset: new FakeElement("button")
  };
  const root = {
    querySelector(selector) {
      return ({
        "[data-tracker-progress]": controls.progress,
        "[data-tracker-count]": controls.count,
        "[data-tracker-status]": controls.status,
        "[data-tracker-reset]": controls.reset
      })[selector] || null;
    }
  };
  const items = tasks.map((task) => {
    const item = new FakeElement("li", task.text);
    item.card = { querySelector: () => ({ textContent: task.title }) };
    return item;
  });
  const storage = {
    getItem(key) {
      if (options.storageThrows) throw new Error("Storage blocked");
      return saved.has(key) ? saved.get(key) : null;
    },
    setItem(key, value) {
      if (options.storageThrows) throw new Error("Storage blocked");
      saved.set(key, value);
    }
  };
  const document = {
    readyState: "complete",
    querySelector: (selector) => selector === "[data-hkw-production-tracker]" ? root : null,
    querySelectorAll: (selector) => selector === ".tracker-checks li" ? items : [],
    createElement: (tag) => new FakeElement(tag)
  };
  const window = {
    localStorage: storage,
    confirm: () => options.confirmResult !== false,
    addEventListener(type, callback) {
      events[type] = callback;
    }
  };

  vm.runInNewContext(script, { document, window, Array, JSON, Math, Set, String, RegExp });
  return { controls, items, saved, events, window };
}

class FakeElement {
  constructor(tagName, textContent = "") {
    this.tagName = tagName;
    this.textContent = textContent;
    this.children = [];
    this.listeners = {};
    this.attributes = {};
    this.dataset = {};
    this.checked = false;
    this.value = 0;
    this.max = 1;
    this.className = "";
  }
  closest(selector) {
    return selector === ".tracker-card" ? this.card : null;
  }
  querySelector(selector) {
    return selector === "h3" && this.card ? this.card.querySelector(selector) : null;
  }
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  addEventListener(type, callback) {
    this.listeners[type] = callback;
  }
  append(...children) {
    this.children.push(...children);
  }
  replaceChildren(...children) {
    this.children = children;
  }
  focus() {}
}

test("production tracker restores saved task IDs and reports progress", () => {
  const id = taskId("Video One", "Approve the first storyboard.");
  const harness = createHarness({ storedValue: JSON.stringify([id]) });
  assert.equal(harness.items[0].children[0].children[0].checked, true);
  assert.equal(harness.items[1].children[0].children[0].checked, false);
  assert.equal(harness.controls.count.textContent, "1 of 2 tasks complete");
  assert.equal(harness.controls.progress.value, 1);
});

test("production tracker saves changes locally and updates the progress display", () => {
  const harness = createHarness();
  const secondInput = harness.items[1].children[0].children[0];
  secondInput.checked = true;
  secondInput.listeners.change();
  const saved = JSON.parse(harness.saved.get("hkw_production_tracker_v1"));
  assert.deepEqual(saved, [taskId("Video One", "Record the approved narration.")]);
  assert.equal(harness.controls.count.textContent, "1 of 2 tasks complete");
});

test("production task IDs remain stable when checklist items are reordered", () => {
  const id = taskId("Video One", "Record the approved narration.");
  const harness = createHarness({
    storedValue: JSON.stringify([id]),
    tasks: [
      { title: "Video One", text: "Record the approved narration." },
      { title: "Video One", text: "Approve the first storyboard." }
    ]
  });
  assert.equal(harness.items[0].children[0].children[0].checked, true);
  assert.equal(harness.items[1].children[0].children[0].checked, false);
});

test("production tracker synchronizes updates from another browser tab", () => {
  const harness = createHarness();
  const id = taskId("Video One", "Approve the first storyboard.");
  harness.events.storage({ key: "hkw_production_tracker_v1", newValue: JSON.stringify([id]) });
  assert.equal(harness.items[0].children[0].children[0].checked, true);
  assert.equal(harness.controls.count.textContent, "1 of 2 tasks complete");
});

test("production tracker remains usable when browser storage is unavailable", () => {
  const harness = createHarness({ storageThrows: true });
  assert.match(harness.controls.status.textContent, /Browser storage is unavailable/);
  const input = harness.items[0].children[0].children[0];
  input.checked = true;
  input.listeners.change();
  assert.equal(harness.controls.count.textContent, "1 of 2 tasks complete");
  assert.match(harness.controls.status.textContent, /Browser storage is unavailable/);
});

test("production tracker reset clears progress only after confirmation", () => {
  const id = taskId("Video One", "Approve the first storyboard.");
  const harness = createHarness({ storedValue: JSON.stringify([id]) });
  harness.controls.reset.listeners.click();
  assert.equal(harness.controls.count.textContent, "0 of 2 tasks complete");
  assert.deepEqual(JSON.parse(harness.saved.get("hkw_production_tracker_v1")), []);
});

test("production tracker exposes accessible controls and never sends checklist data to a server", () => {
  assert.match(html, /data-hkw-production-tracker/);
  assert.match(html, /data-tracker-progress/);
  assert.match(html, /data-tracker-reset/);
  assert.match(html, /role="status" aria-live="polite" tabindex="-1"/);
  assert.match(html, /healthy-kids-world-captions\.html/);
  assert.match(script, /aria-label", "Mark complete: "/);
  assert.match(script, /aria-valuetext/);
  assert.doesNotMatch(script, /fetch\s*\(|XMLHttpRequest|sendBeacon|document\.cookie/);
});


test("production tracker ignores stale task IDs left by removed checklist items", () => {
  const validId = taskId("Video One", "Approve the first storyboard.");
  const harness = createHarness({ storedValue: JSON.stringify(["task-stale000", validId]) });
  assert.equal(harness.items[0].children[0].children[0].checked, true);
  assert.equal(harness.items[1].children[0].children[0].checked, false);
  const secondInput = harness.items[1].children[0].children[0];
  secondInput.checked = true;
  secondInput.listeners.change();
  const saved = JSON.parse(harness.saved.get("hkw_production_tracker_v1"));
  assert.deepEqual(saved, [validId, taskId("Video One", "Record the approved narration.")]);
});
