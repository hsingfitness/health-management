const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { webcrypto } = require("node:crypto");

const adminJs = fs.readFileSync(path.join(__dirname, "..", "js", "admin.js"), "utf8");
const start = adminJs.indexOf("function renderLocalHealthSubmission");
const end = adminJs.indexOf("function initTabs", start);
const intakeHandler = adminJs.slice(start, end);
const adminHtml = fs.readFileSync(path.join(__dirname, "..", "admin.html"), "utf8");

test("health intake requires both encrypted copies before acknowledgement in supported browsers", () => {
    assert.match(adminJs, /window\.showDirectoryPicker/);
    assert.match(adminJs, /let localHealthBackupDirectory = null/);
    assert.match(intakeHandler, /Choose the automatic backup folder first/);
    assert.match(intakeHandler, /await writable\.close\(\);[\s\S]*?primaryVerification\.text\(\)[\s\S]*?await backupWritable\.close\(\);[\s\S]*?backupVerification\.text\(\)[\s\S]*?confirmSavedReceipt\(\);/);
    assert.match(adminJs, /message\.type === "ack_received"/);
    assert.match(adminJs, /Server confirmed receipt/);
    assert.match(adminHtml, /local-health-backup-folder/);
    assert.match(adminHtml, /local-health-backup-status/);
    assert.doesNotMatch(adminHtml, /id="local-health-email-copy" checked/);
});

test("health intake clears temporary plaintext and expires unconfirmed inbox items", () => {
    assert.match(intakeHandler, /const TEMPORARY_INTAKE_TTL_MS = 120000/);
    assert.match(intakeHandler, /message\.data = null/);
    assert.match(intakeHandler, /encryptedFile = null/);
    assert.match(intakeHandler, /Temporary submission expired/);
    assert.doesNotMatch(adminJs, /localStorage\.setItem\([^\n]*(health|submission)/i);
    assert.doesNotMatch(adminJs, /sessionStorage\.setItem\([^\n]*(health|submission)/i);
    assert.doesNotMatch(adminJs, /indexedDB\.open\([^\n]*(health|submission)/i);
});

test("manual browser fallback explicitly requires operator confirmation of both copies", () => {
    assert.match(intakeHandler, /I saved both encrypted copies — confirm receipt/);
    assert.match(intakeHandler, /awaitingManualSaveConfirmation = true/);
    assert.match(intakeHandler, /receipt: "saved"/);
    assert.doesNotMatch(intakeHandler, /Download initiated and receipt acknowledged/);
    assert.doesNotMatch(intakeHandler, /file saved successfully/i);
});

test("patient form requires the saved-receipt intake protocol version", () => {
    const assessmentJs = fs.readFileSync(path.join(__dirname, "..", "js", "assessment.js"), "utf8");
    assert.match(assessmentJs, /capability\.version !== 3/);
});

test("synthetic backup restore-test generator creates a decryptable non-patient file", async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "hm-health-restore-test-"));
    try {
        const generator = path.join(__dirname, "..", "tools", "create-health-backup-test-file.js");
        execFileSync(process.execPath, [generator], {
            cwd: tempDir,
            input: "synthetic-test-passphrase-123\n",
            encoding: "utf8"
        });
        const envelopePath = path.join(tempDir, "health-backup-restore-test.encrypted.json");
        const envelope = JSON.parse(fs.readFileSync(envelopePath, "utf8"));
        assert.equal(envelope.format, "HM-ENCRYPTED-HEALTH-SUBMISSION");
        assert.equal(envelope.cipher, "AES-256-GCM");
        const encoder = new TextEncoder();
        const material = await webcrypto.subtle.importKey(
            "raw", encoder.encode("synthetic-test-passphrase-123"), "PBKDF2", false, ["deriveKey"]
        );
        const key = await webcrypto.subtle.deriveKey(
            { name: "PBKDF2", salt: Buffer.from(envelope.salt, "base64"), iterations: 310000, hash: "SHA-256" },
            material,
            { name: "AES-GCM", length: 256 },
            false,
            ["decrypt"]
        );
        const clear = await webcrypto.subtle.decrypt(
            { name: "AES-GCM", iv: Buffer.from(envelope.iv, "base64") },
            key,
            Buffer.from(envelope.ciphertext, "base64")
        );
        const record = JSON.parse(new TextDecoder().decode(clear));
        assert.equal(record.synthetic_test, true);
        assert.equal(record.contains_real_patient_data, false);
        assert.match(record.test_message, /backup can be restored/);
    } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
    }
});
