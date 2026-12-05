const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const workflow = fs.readFileSync(
    path.join(__dirname, "..", ".github", "workflows", "backend-tests.yml"),
    "utf8"
);

test("quality workflow watches frontend, legal, asset and workflow changes on pushes and PRs", () => {
    const pushPaths = workflow.split("  push:")[1].split("  pull_request:")[0];
    const pullRequestPaths = workflow.split("  pull_request:")[1].split("\njobs:")[0];
    for (const paths of [pushPaths, pullRequestPaths]) {
        assert.match(paths, /"js\/\*\*"/);
        assert.match(paths, /"\*\.html"/);
        assert.match(paths, /"legal\/\*\*"/);
        assert.match(paths, /"assets\/\*\*"/);
        assert.match(paths, /"\.github\/workflows\/\*\*"/);
    }
});
