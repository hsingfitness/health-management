# One-off Health Intake: Operator Guide

## Intended workflow

1. The operator signs in to the Health Management admin dashboard using the super-admin account.
2. The operator leaves the dashboard open and waits until **Local Health Submission Receiver** shows **Connected — ready to receive**.
3. A user completes the one-off health information form and explicitly agrees to send the information to the operator.
4. The backend relays the submission in memory to the connected admin browser. It does not write the submitted details to the website database.
5. The operator enters a passphrase of at least 12 characters and selects **Download encrypted file to this computer**.
6. The browser encrypts the JSON file with AES-256-GCM using a PBKDF2-SHA256-derived key before downloading it.
7. The backend receives an acknowledgement and returns the one-off general wellness response to the user.

## Important operating conditions

- The super-admin browser must be connected before a user submits. If it is offline, the API rejects the submission; there is no website-side queue or retry store.
- The relay exists only in application memory while the request is active. A process restart, deployment or disconnection can interrupt a submission.
- Keep the downloaded encrypted file and its passphrase separately. The operator cannot recover the file if the passphrase is lost.
- Use a device protected by a strong login and full-disk encryption. Avoid shared computers and unencrypted backups.
- The offline decryptor is tools/local-health-decrypt.html. It decrypts the selected file in the browser; it does not upload the file. A decrypted copy should only be saved when necessary and should be protected appropriately.
- The browser may retain the downloaded file in its Downloads folder. The operator is responsible for moving it to the intended protected local folder and managing its retention.
- The website still stores ordinary account and commerce information needed for login, orders, payments and fulfilment. It does not store detailed health submissions as user medical-history records.

## Scope and limitations

- The current generated response uses simple text rules and general wellness information. It is not an AI diagnosis, clinical triage, treatment recommendation or substitute for a registered health practitioner.
- The form collects information for one submission only. It does not create a longitudinal patient profile or track changes over time.
- This relay uses in-memory process state. It is designed for the existing single-instance backend. Do not scale the backend horizontally without replacing this relay with a properly designed shared real-time transport.
- No submission should be described as received until the operator has initiated the encrypted download and the browser has sent its acknowledgement.
