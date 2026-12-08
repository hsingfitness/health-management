const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const overview = fs.readFileSync(path.join(ROOT, "healthy-kids-world.html"), "utf8");

test("Healthy Kids World distinguishes available learning resources from unfinished video production", () => {
  assert.match(overview, /Core learning resources available/);
  assert.match(overview, /final animation production in progress/);
  assert.match(overview, /short silent browser previews/);
  assert.match(overview, /full narrated videos are still in production/);
  assert.doesNotMatch(overview, /5 illustrated e-books|5 children's workbooks/);
});

test("Healthy Kids World overview lists the current complete learning resource set", () => {
  const expectedLinks = [
    "healthy-kids-world-videos.html",
    "healthy-kids-world-ebooks.html",
    "healthy-kids-world-worksheets.html",
    "healthy-kids-world-teacher-resources.html",
    "healthy-kids-world-parent-guide.html",
    "healthy-kids-world-assessment-pack.html",
    "healthy-kids-world-quiz.html",
    "healthy-kids-world-certificate.html",
    "healthy-kids-world-captions.html"
  ];
  expectedLinks.forEach((file) => {
    assert.ok(fs.existsSync(path.join(ROOT, file)), "Expected resource page to exist: " + file);
    assert.ok(overview.includes(file), "Overview should link to: " + file);
  });
  assert.match(overview, /5 printable student activity worksheets/);
  assert.match(overview, /5 teacher lesson plans/);
  assert.match(overview, /Interactive 20-question quiz/);
  assert.match(overview, /Browser-local progress dashboard and completion certificate/);
  assert.match(overview, /A six-step family learning journey/);
  assert.equal((overview.match(/class="kids-world-step"/g) || []).length, 6);
  assert.match(overview, /STEP 01[\s\S]*STEP 06/);
  assert.match(overview, /Try an activity/);
  assert.match(overview, /Recognise progress/);
});

test("e-book collection is described as story-based rather than illustrated artwork", () => {
  const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-ebooks.html"), "utf8");
  assert.match(library, /Five Original E-books/);
  assert.match(overview, /5 original story-based e-books with browser read-aloud/);
});

test("all five e-book pages accurately disclose that final illustrations are still in production", () => {
  const pages = [
    "healthy-kids-world-ebook-food-safety.html",
    "healthy-kids-world-ebook-oral-health.html",
    "healthy-kids-world-ebook-body-systems.html",
    "healthy-kids-world-ebook-fitness.html",
    "healthy-kids-world-ebook-nutrition.html"
  ];
  pages.forEach((file, index) => {
    const page = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(page, new RegExp("STORY-BASED E-BOOK 0" + (index + 1)));
    assert.match(page, /Current edition: text-first storybook/);
    assert.match(page, /Original character and scene illustrations are still in production/);
    assert.doesNotMatch(page, /ILLUSTRATED E-BOOK/);
  });
  const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-ebooks.html"), "utf8");
  assert.match(library, /Finished character and scene illustrations are still in production/);
});
