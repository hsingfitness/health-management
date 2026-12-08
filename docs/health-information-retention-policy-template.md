# Health information retention and backup policy template

**Status: draft — must be completed and approved by the service operator before collecting real patient information.**

This template is an operational control, not legal advice. The correct retention period depends on the service being delivered, the legal entity, whether the operator is a registered health practitioner, the patient group, and the applicable Commonwealth and state or territory laws, professional standards, contracts, and insurer requirements.

## 1. Classify each submission before collection

For each form, record:

- Service purpose and whether the submission is a clinical record, a health-service record, a general enquiry, or a non-clinical wellness questionnaire.
- The organisation and person responsible for the record.
- Whether the Privacy Act 1988 (Cth), Australian Privacy Principles, NSW Health Records and Information Privacy Act 2002, another state or territory health-records law, or a public-sector records authority applies.
- Whether a professional registration standard, contract, court order, litigation hold, or insurer requirement imposes additional retention duties.
- Whether the form collects only necessary information and whether a less sensitive alternative is possible.

Do not assume that calling a form a "wellness questionnaire" means it is outside health-records or privacy obligations.

## 2. NSW starting point — verify whether it applies

For a **private-sector health service provider in NSW**, section 25 of the *Health Records and Information Privacy Act 2002 (NSW)* sets minimum retention periods for health information:

- Information collected while the person was an adult: 7 years from the last occasion on which that provider supplied a health service to the person.
- Information collected while the person was under 18: until the person turns 25.
- When a provider deletes or disposes of health information, section 25 also requires a record of the person's name, the period covered, and the disposal date.

The *Health Practitioner Regulation (New South Wales) Regulation 2025* separately requires medical practitioners and medical corporations to keep patient records for at least 7 years from the date of last entry, or until the patient is 25 if the patient was under 18 at the date of last entry. Its scope and interaction with other requirements must be checked for the particular practice.

These rules are not a universal retention schedule for every website, questionnaire, wellness service, or organisation. Whether this project operator is a health service provider, whether a particular submission forms part of a patient record, and which trigger applies must be confirmed before choosing a retention period. Other professional, contractual, insurance, litigation, and jurisdictional obligations may require longer retention.

Official references:
- NSW Information and Privacy Commission, [retention and storage guide for private NSW health service providers](https://www.ipc.nsw.gov.au/resources/fact-sheet-guide-retention-and-storage-health-information-nsw-private-health-service-providers)
- [Health Records and Information Privacy Act 2002 (NSW), section 25](https://legislation.nsw.gov.au/view/html/inforce/current/act-2002-71#page=23)
- [Health Practitioner Regulation (New South Wales) Regulation 2025, regulation 8](https://legislation.nsw.gov.au/view/whole/pdf/inforce/2025-12-02/sl-2025-0430#page=7)
- OAIC, [Australian Privacy Principle 11 guidelines](https://www.oaic.gov.au/privacy/australian-privacy-principles/australian-privacy-principles-guidelines/chapter-11-app-11-security-of-personal-information)

## 3. Retention schedule — operator must complete

Do not activate a fixed automatic deletion timer until these fields have been checked and approved.

| Record class | Approved retention period | Trigger for starting period | Authority / reason | Owner |
|---|---|---|---|---|
| Clinical / patient health record | TO BE DETERMINED | TO BE DETERMINED | TO BE VERIFIED | TO BE ASSIGNED |
| Non-clinical enquiry | TO BE DETERMINED | TO BE DETERMINED | TO BE VERIFIED | TO BE ASSIGNED |
| Consent and privacy notices | TO BE DETERMINED | TO BE DETERMINED | TO BE VERIFIED | TO BE ASSIGNED |
| Security / access audit records | TO BE DETERMINED | TO BE DETERMINED | TO BE VERIFIED | TO BE ASSIGNED |

A record subject to a legal hold, complaint, investigation, or other valid preservation requirement must not be deleted under the ordinary schedule until the hold is released.

## 4. Backup procedure

The admin receiver now supports a session-selected local backup folder in compatible browsers:

1. Use a dedicated, access-controlled folder on an encrypted local disk. Prefer a separately connected encrypted external drive for the second copy.
2. Open the admin receiver and choose the backup folder before handling submissions.
3. For each submission, save the primary encrypted file and let the browser write the second encrypted copy to the selected folder.
4. The application sends the saved receipt only after both writes close successfully and the server confirms the acknowledgement.
5. Keep the decryption passphrase separate from both copies. Do not store it in the backup folder, source control, or the same email as the encrypted file.
6. After reloading the admin page, choose the backup folder again. The folder handle is deliberately held in tab memory only and is not persisted in browser storage.
7. Keep a further independent/off-site encrypted backup if the service's recovery objectives require protection against loss of the whole device or premises. This project does not configure cloud backup.

If the browser does not support the File System Access API, use the manual two-copy workflow and verify both copies before confirming the receipt. Do not treat a browser download-start event as proof of a backup.

## 5. Recovery test

Use synthetic data only; never use a real patient's record for a test.

1. On the local admin computer, run `node tools/create-health-backup-test-file.js`.
2. Enter a unique test passphrase of at least 16 characters. The script creates `health-backup-restore-test.encrypted.json` containing no patient information.
3. Copy the test file to the same backup destination used for operational records.
4. Open the offline decryptor at `tools/local-health-decrypt.html`. For a true offline test, download the HTML file first, disconnect from the network, then open it locally in a supported browser.
5. Select the copied encrypted file and enter the test passphrase.
6. Confirm the decrypted output contains `synthetic_test: true`, `contains_real_patient_data: false`, and the expected test message.
7. Repeat from the independent backup copy. Record the date, operator, source copy, result, and any corrective action.
8. Delete the synthetic plaintext test output after the check. Retain or delete the synthetic encrypted test file according to the test procedure.

Run a recovery test at least quarterly and after a material change to encryption, the decryptor, backup media, or backup procedure. This is a recommended operational interval, not a statutory period.

## 6. Recovery objectives and incident response

- A web/API outage stops new intake but should not delete previously saved local encrypted copies.
- The in-memory relay does not queue or replay submissions after a process restart. A submission without confirmed receipt must be treated as not received; the patient should be shown a failure state and asked to retry only after the receiver is available.
- Loss of the only encrypted copy or its passphrase may make a record unrecoverable.
- If a device or backup drive is lost, stolen, damaged, or suspected compromised, restrict access, preserve relevant evidence, assess whether personal information was exposed, and follow the applicable breach-response and notification requirements.
- Do not claim a backup is complete until the copy has been verified and a restore test has succeeded.

## 7. Disposal and deletion

When a record is no longer required and no legal hold applies, follow the approved schedule. Consider all copies: primary files, secondary backup files, external drives, email attachments, exports, and any other locations under the operator's control. OAIC APP Guidelines explain that APP 11.2 requires reasonable steps to destroy or de-identify personal information when it is no longer needed, subject to exceptions including a legal retention requirement; the guidance also discusses copies in archives and backups.

Document what was destroyed, when, by whom, under which approved schedule, and how backup rotation or sanitisation was handled.

## 8. Approval gate

Before public use with real patient information, the responsible operator must fill in and approve the retention schedule, confirm applicable privacy obligations, publish an accurate privacy notice, establish an independent backup, and successfully complete a restore test. If these conditions are not met, restrict the form to synthetic test data.
