const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const videos = [
  { slug: "food-safety", page: "healthy-kids-world-video-food-safety.html", seconds: 210 },
  { slug: "oral-health", page: "healthy-kids-world-video-oral-health.html", seconds: 210 },
  { slug: "body-systems", page: "healthy-kids-world-video-body-systems.html", seconds: 240 },
  { slug: "fitness", page: "healthy-kids-world-video-fitness.html", seconds: 210 },
  { slug: "nutrition", page: "healthy-kids-world-video-nutrition.html", seconds: 210 }
];

function toSeconds(timecode) {
  const match = timecode.match(/^(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/);
  assert.ok(match, "Expected a valid WebVTT timestamp: " + timecode);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
}

test("all five animation storyboards link to caption and transcript handoff", () => {
  const page = fs.readFileSync(path.join(ROOT, "healthy-kids-world-captions.html"), "utf8");
  const library = fs.readFileSync(path.join(ROOT, "healthy-kids-world-videos.html"), "utf8");
  const audio = fs.readFileSync(path.join(ROOT, "healthy-kids-world-audio-production.html"), "utf8");
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  assert.match(page, /Important production status/);
  assert.match(page, /Re-time every cue against the final edited audio/);
  assert.match(library, /healthy-kids-world-captions\.html/);
  assert.match(audio, /healthy-kids-world-captions\.html/);
  assert.match(sitemap, /healthy-kids-world-captions\.html/);
  videos.forEach((video) => {
    const storyboard = fs.readFileSync(path.join(ROOT, video.page), "utf8");
    assert.match(storyboard, /healthy-kids-world-captions\.html/);
  });
});

test("five WebVTT drafts have valid ordered scene cues and expected target durations", () => {
  videos.forEach((video) => {
    const file = path.join(ROOT, "assets", "hkw", "captions", video.slug + ".vtt");
    const content = fs.readFileSync(file, "utf8");
    assert.match(content, /^WEBVTT\n/);
    assert.match(content, /NOTE Draft cue boundaries follow storyboard scene timings/);
    const cueBlocks = content.trim().split(/\n\n+/).filter((block) => /^\d+\n/.test(block));
    assert.equal(cueBlocks.length, 5, video.slug + " should have five scene cues");
    let previousEnd = 0;
    cueBlocks.forEach((block, index) => {
      const lines = block.split("\n");
      const timing = lines[1].match(/^(\d{2}:\d{2}:\d{2}\.\d{3}) --> (\d{2}:\d{2}:\d{2}\.\d{3})$/);
      assert.ok(timing, video.slug + " cue " + (index + 1) + " has invalid timing");
      const start = toSeconds(timing[1]);
      const end = toSeconds(timing[2]);
      assert.ok(start >= previousEnd, "Cues must be chronological and non-overlapping");
      assert.ok(end > start, "Cue end must follow cue start");
      assert.ok(lines.slice(2).join(" ").trim().length > 0, "Cue text must not be empty");
      previousEnd = end;
    });
    assert.equal(previousEnd, video.seconds, video.slug + " final cue should match the storyboard runtime");
  });
});

test("five plain-text transcripts contain draft warnings and all five scene labels", () => {
  videos.forEach((video) => {
    const content = fs.readFileSync(path.join(ROOT, "assets", "hkw", "captions", video.slug + ".txt"), "utf8");
    assert.match(content, /DRAFT STATUS/);
    for (let scene = 1; scene <= 5; scene += 1) {
      assert.match(content, new RegExp("SCENE " + scene + " ·"));
    }
    assert.ok(content.length > 500);
    assert.doesNotMatch(content, /<script|<iframe/i);
  });
});


test("each caption cue boundary exactly matches its storyboard scene timing", () => {
  videos.forEach((video) => {
    const storyboard = fs.readFileSync(path.join(ROOT, video.page), "utf8");
    const storyboardRanges = [...storyboard.matchAll(/<tr><th scope="row">(\\d{2}:\\d{2})–(\\d{2}:\\d{2})<\\/th>/g)]
      .map((match) => [match[1], match[2]]);
    const caption = fs.readFileSync(path.join(ROOT, "assets", "hkw", "captions", video.slug + ".vtt"), "utf8");
    const cueBlocks = caption.trim().split(/\\n\\n+/).filter((block) => /^\\d+\\n/.test(block));
    assert.equal(storyboardRanges.length, 5, video.slug + " storyboard must define five timed scenes");
    assert.equal(cueBlocks.length, storyboardRanges.length, video.slug + " must have one caption cue per storyboard scene");
    cueBlocks.forEach((block, index) => {
      const timing = block.split("\\n")[1].match(/^(\\d{2}):(\\d{2}):(\\d{2})\\.\\d{3} --> (\\d{2}):(\\d{2}):(\\d{2})\\.\\d{3}$/);
      assert.ok(timing, video.slug + " cue " + (index + 1) + " must use valid WebVTT timing");
      const start = timing[1] + ":" + timing[2];
      const end = timing[5] + ":" + timing[6];
      assert.deepEqual([start, end], storyboardRanges[index], video.slug + " cue " + (index + 1) + " must match its storyboard scene");
    });
  });
});
