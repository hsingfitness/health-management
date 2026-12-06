const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const adminJs = fs.readFileSync(path.join(__dirname, "..", "js", "admin.js"), "utf8");
const start = adminJs.indexOf("function renderLocalHealthSubmission");
const end = adminJs.indexOf("function initTabs", start);
const intakeHandler = adminJs.slice(start, end);

test("health intake checks the receiver before download and acknowledgement", () => {
    const socketGuard = intakeHandler.indexOf("socket.readyState !== WebSocket.OPEN");
    const downloadRequest = intakeHandler.indexOf("link.click()");
    const acknowledgement = intakeHandler.indexOf('socket.send(JSON.stringify({ type: "ack"');
    const clearPayload = intakeHandler.indexOf("message.data = null");

    assert.notEqual(socketGuard, -1);
    assert.ok(socketGuard < downloadRequest);
    assert.ok(downloadRequest < acknowledgement);
    assert.ok(acknowledgement < clearPayload);
});

test("health intake never claims that the encrypted file was safely saved", () => {
    assert.match(intakeHandler, /Download initiated and receipt acknowledged — verify that the encrypted file was saved/);
    assert.match(intakeHandler, /submission was not confirmed/i);
    assert.doesNotMatch(intakeHandler, /receipt confirmed|file saved successfully/i);
});
