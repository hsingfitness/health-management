# Privacy-safe website analytics design

**Status:** Design only — not implemented or collecting analytics data.

## 1. Purpose

Measure whether the website is reliable and whether its public pages are useful without creating individual visitor profiles or collecting health-related behaviour.

The first release should answer operational questions such as:

- Is the website available?
- Are pages and APIs responding normally?
- Are contact and account workflows completing?
- Is overall website usage changing over time?

It should not attempt to infer a visitor's health interests, conditions, symptoms, or course of treatment.

## 2. Explicit exclusions

Never collect, transmit, or derive analytics from:

- Health Assessment answers, form fields, uploaded files, generated reports, or consent text.
- Health-related search terms, free-text input, product search text, or form validation content.
- Individual Education course slugs, lesson progress, or reading history.
- User IDs, email addresses, names, phone numbers, account tokens, Stripe customer IDs, order IDs, or payment identifiers.
- Full URLs containing query strings or fragments, referrer URLs, IP addresses, precise location, or device fingerprints.
- Individual VIP/member status or a user-level purchase history.

Do not install Google Analytics, advertising pixels, session replay, heatmaps, or third-party behavioural trackers as part of this design.

## 3. Proposed metrics

| Metric | Aggregation | Notes |
|---|---|---|
| Website availability | Hourly uptime and response-time summaries | Infrastructure monitoring, not visitor tracking |
| Public website usage | Daily total page requests | No per-user or per-page health-interest profile |
| Contact workflow | Daily accepted/rejected totals | Never store enquiry text or sender details in analytics |
| Account workflow | Daily signup/login success and failure totals | No account identifiers or credential data |
| Marketplace | Daily overall page-view total | No product, category, search, or cart contents |
| Payment workflow | Daily success/failure totals by broad workflow | No customer, order, amount, or Stripe identifiers |

Health Assessment submissions and Education lesson activity are deliberately excluded from the initial analytics scope. They may reveal sensitive health interests even when the underlying form answers are omitted.

## 4. Data-minimised event design

If implementation is approved later, the browser or server should emit only a small allowlisted event name. The collector should:

1. Accept only documented event names; reject arbitrary event properties.
2. Map requests to a small, fixed route group rather than storing full URLs.
3. Increment a daily aggregate counter directly.
4. Discard the event payload after the counter update; do not retain raw event rows.
5. Avoid cookies, local storage identifiers, session IDs, user IDs, IP logging for analytics, and cross-site identifiers.
6. Never join analytics aggregates to users, subscriptions, orders, health submissions, or support enquiries.

If security controls require transient request metadata for rate limiting, keep that separate from analytics and do not reuse it to build visitor profiles.

## 5. Storage and access

- Use a separate aggregate-only data structure if persistent counters are approved.
- Do not write analytics events into health-submission tables, order tables, or account records.
- Do not store raw event streams.
- Retain daily aggregate counters for a proposed maximum of 13 months, then delete or roll them into non-identifying monthly totals.
- Restrict the aggregate dashboard and exports to authorised super-admin access.
- Display totals only; suppress small breakdowns where they could reveal an individual action.

## 6. Dashboard design

The first dashboard should contain only:

- Availability and response-time trend.
- Daily total public page requests.
- Daily contact workflow totals.
- Daily signup/login totals.
- Daily Marketplace page requests.
- Daily payment workflow totals.

Do not show visitor journeys, user-level timelines, health-topic interests, course histories, or individual conversion funnels.

## 7. Rollout and approval gates

**Phase A — No collection (current state).** Keep this document as a design proposal only. No analytics code, database table, tracking script, or new third-party provider is enabled.

**Phase B — Privacy and security review.** Confirm the intended metrics, privacy notice wording, retention, access control, and whether consent or other notices are required. Review applicable Australian privacy obligations, including the Privacy Act and NSW health privacy requirements where relevant. This document is not legal advice.

**Phase C — Aggregate-only implementation.** Only after explicit approval, implement the allowlisted counters in a separate, testable change. Do not modify the health-intake transport or encryption flow.

**Phase D — Verification.** Test that forbidden fields are rejected, no raw events are retained, no identifiers are emitted, access is restricted, and retention is enforced.

## 8. Acceptance criteria

Analytics must not launch unless all of the following are true:

- No health answers, health form fields, or health report data enter the collector.
- No direct identifiers, stable visitor IDs, raw IP addresses, or full query URLs are stored.
- No user-level or health-topic-level browsing history can be reconstructed.
- Raw event payloads are not persisted.
- Aggregates are isolated from account, order, payment, and health-submission records.
- Access and retention controls have automated tests.
- Privacy notices and required approvals are complete.

**Decision:** Keep analytics in design-only mode until the privacy review and explicit implementation approval are complete.
