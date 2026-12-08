# Health submission handling, backup, and retention

## Scope

This procedure applies to one-off wellness/health-information submissions received through the Health Management admin dashboard. The website/API is an ephemeral relay; it does not create a server-side health-history record. This is not a substitute for a compliant clinical-record system if the operator is providing regulated health services.

## Transport and temporary handling

1. Patients use the public HTTPS website.
2. The admin browser connects to the API using WSS and authenticates as the current super-admin.
3. The API relays the submission in memory only. It does not queue the plaintext in a database or on disk.
4. The browser encrypts the submission using AES-256-GCM. The passphrase must be unique and at least 16 characters.
5. The server waits up to 120 seconds for an explicit saved-file acknowledgement. A download-start event alone is not an acknowledgement.
6. Browsers with the File System Access API acknowledge after the encrypted file write closes. Other browsers require the operator to confirm that the downloaded file was saved.
7. Plaintext references are cleared from the browser after encryption; unhandled inbox items expire after 120 seconds. The server removes the pending acknowledgement waiter after success, timeout, or disconnect.

The API must not report a successful submission if the receiver is disconnected or the acknowledgement window expires.

## Operator backup procedure

Health submission files are encrypted before leaving the browser. No AWS service or automated off-site backup is configured by this project change.

For any submission that must be retained:

1. Save the encrypted file to an access-controlled device with full-disk encryption enabled.
2. Create a second encrypted backup on an independently stored, access-controlled medium if the record's retention and continuity requirements call for one.
3. Keep the decryption passphrase separately from the encrypted file. Do not put it in the same email, folder, or backup medium.
4. Restrict access to the file and passphrase to authorised people; do not upload plaintext health data to public drives, source control, analytics, or support tickets.
5. Periodically test recovery using a synthetic test file. Confirm that the backup can be opened and decrypted before relying on it.
6. Record who owns the backup, where it is held, who can access it, when it was last restore-tested, and when it is due for review.

The web application does not currently automate these local backup steps. Do not tell patients that their submission is backed up until the operator has verified the backup.

## Retention and deletion

- Do not automatically delete an encrypted record merely because the network transfer completed.
- The operator must decide whether a submission is a transient wellness enquiry or a record that must be retained as part of a health service.
- Set and document a retention period before collecting real patient information. The applicable period depends on the service, the operator's professional status, the patient's age, and relevant Australian Commonwealth/NSW privacy and health-records obligations.
- When a record is no longer required, securely delete working copies and backups according to the documented schedule, accounting for backup rotation and any legal hold.
- If the operator cannot establish the applicable retention and privacy requirements, do not enable public collection of real patient health information until appropriate Australian legal/privacy advice has been obtained.

## Recovery expectations

- A website redeployment does not delete locally saved encrypted files.
- A website/API outage prevents new submissions but does not remove previously saved local files.
- Loss of the only device or loss of the passphrase can make an encrypted file unrecoverable. Maintain and test an independent encrypted backup when the record must be retained.
- The current ephemeral relay intentionally cannot replay a submission after a receiver outage or process restart. The patient must be shown a failure message and may retry after the receiver is available.
