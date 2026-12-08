const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const adminJs = fs.readFileSync(path.join(__dirname, "..", "js", "admin.js"), "utf8");
const start = adminJs.indexOf("function renderLocalHealthSubmission");
const end = adminJs.indexOf("function initTabs", start);
const intakeHandler = adminJs.slice(start, end);

test("health intake acknowledges only after saved-file confirmation", () => {
    assert.match(intakeHandler, /socket.readyState !== WebSocket.OPEN/);
    assert.match(intakeHandler, /receipt: "saved"/);
    assert.match(intakeHandler, /await writable.close\(\);[\s\S]*?confirmSavedReceipt\(\);/);
    assert.match(intakeHandler, /awaitingManualSaveConfirmation = true;[\s\S]*?I have saved the encrypted file — confirm receipt/);
    assert.match(intakeHandler, /confirmSavedReceipt\(\)/);
    assert.match(intakeHandler, /card\.confirmServerAck = \(\) =>/);
    assert.match(adminJs, /message\.type === "ack_received"/);
    assert.match(adminJs, /Server confirmed receipt/);
});

test("health intake clears temporary plaintext and expires unconfirmed inbox items", () => {
    assert.match(intakeHandler, /const TEMPORARY_INTAKE_TTL_MS = 120000/);
    assert.match(intakeHandler, /message\.data = null/);
    assert.match(intakeHandler, /encryptedFile = null/);
    assert.match(intakeHandler, /Temporary submission expired/);
    assert.doesNotMatch(intakeHandler, /localStorage\.setItem\([^\n]*(health|submission)/i);
    assert.doesNotMatch(intakeHandler, /sessionStorage\.setItem\([^\n]*(health|submission)/i);
});

test("health intake never claims that a download-start event proves durable storage", () => {
    assert.match(intakeHandler, /I have saved the encrypted file — confirm receipt/);
    assert.match(intakeHandler, /The file may be saved, but receipt has not been confirmed/);
    assert.doesNotMatch(intakeHandler, /Download initiated and receipt acknowledged/);
    assert.doesNotMatch(intakeHandler, /file saved successfully/i);
});


test("patient form requires the saved-receipt intake protocol version", () => {
    const assessmentJs = fs.readFileSync(path.join(__dirname, "..", "js", "assessment.js"), "utf8");
    assert.match(assessmentJs, /capability\.version !== 3/);
});
