#!/usr/bin/env node
"use strict";

// Creates synthetic, non-patient data for a periodic encrypted-backup restore test.
// Run locally with: node tools/create-health-backup-test-file.js
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const { webcrypto } = require("node:crypto");

(async () => {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    try {
        const passphrase = await rl.question("Test passphrase (16+ characters; do not reuse a patient passphrase): ");
        if (passphrase.length < 16) throw new Error("Use at least 16 characters.");
        const out = path.resolve(process.cwd(), "health-backup-restore-test.encrypted.json");
        if (fs.existsSync(out)) throw new Error("Refusing to overwrite an existing file: " + out);

        const encoder = new TextEncoder();
        const salt = webcrypto.getRandomValues(new Uint8Array(16));
        const iv = webcrypto.getRandomValues(new Uint8Array(12));
        const material = await webcrypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
        const key = await webcrypto.subtle.deriveKey(
            { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
            material,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt"]
        );
        const syntheticRecord = {
            synthetic_test: true,
            purpose: "backup_restore_verification_only",
            created_at: new Date().toISOString(),
            test_message: "If this exact message is visible after decryption, the backup can be restored.",
            contains_real_patient_data: false
        };
        const ciphertext = await webcrypto.subtle.encrypt(
            { name: "AES-GCM", iv },
            key,
            encoder.encode(JSON.stringify(syntheticRecord))
        );
        const b64 = (value) => Buffer.from(value).toString("base64");
        const envelope = {
            format: "HM-ENCRYPTED-HEALTH-SUBMISSION",
            version: 1,
            cipher: "AES-256-GCM",
            kdf: "PBKDF2-SHA256",
            iterations: 310000,
            salt: b64(salt),
            iv: b64(iv),
            ciphertext: b64(ciphertext)
        };
        fs.writeFileSync(out, JSON.stringify(envelope, null, 2), { mode: 0o600, flag: "wx" });
        stdout.write("Created synthetic encrypted restore-test file: " + out + "\n");
        stdout.write("Open the offline decryptor, select this file, enter the test passphrase, and verify synthetic_test=true.\n");
    } finally {
        rl.close();
    }
})().catch((error) => {
    console.error("Restore-test file was not created: " + error.message);
    process.exitCode = 1;
});
