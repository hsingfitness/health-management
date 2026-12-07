# Website performance testing

## What CI measures

The Lighthouse workflow audits the checked-out pull-request code, served locally by a small static HTTP server that applies gzip compression to text assets, approximating CDN compression. It tests the homepage, Marketplace, Health Services, Education Membership, and Contact pages in both mobile and desktop configurations. Each page is measured three times per configuration.

Marketplace product/category requests use a small synthetic local fixture so the real production catalogue is neither queried nor modified. The workflow stores Lighthouse HTML and JSON reports as a GitHub Actions artifact for 14 days. It does not publish reports to a public Lighthouse upload service and does not require application secrets.

## Metrics

- Lighthouse Performance score: a lab score summarising loading and responsiveness signals.
- Largest Contentful Paint (LCP): lab estimate of when the main visible content appears.
- Cumulative Layout Shift (CLS): visual layout movement during the measured load.
- Total Blocking Time (TBT): main-thread blocking during loading; a useful lab proxy for responsiveness.
- Accessibility, Best Practices, and SEO: supporting quality audits.

Initial performance and metric thresholds are warnings, not hard failures. This establishes a baseline before setting stricter budgets; Lighthouse results can vary with runner load and third-party resource timing. Accessibility has an initial minimum score gate.

## Lab data versus real-user Core Web Vitals

Lighthouse uses simulated device and network conditions. It does not measure actual visitors' field INP or provide Chrome User Experience Report (CrUX) data. Field Core Web Vitals require an eligible real-user data source such as CrUX/Search Console or a deliberately designed first-party measurement system. Do not describe Lighthouse lab values as actual user experience measurements.

Any future field analytics must be reviewed separately for privacy, data minimisation, consent, retention, and aggregation. Health questionnaire answers, symptoms, medical history, account identifiers, and sensitive form contents must never be collected as performance telemetry.

## Reviewing a run

1. Open the Lighthouse performance workflow for the pull request.
2. Download the lighthouse-reports artifact.
3. Compare mobile and desktop reports for the same page.
4. Prioritise repeated problems affecting LCP, CLS, TBT, and the largest assets.
5. Re-run after each focused optimisation before changing thresholds.

The workflow is an automated lab audit; it does not replace testing on representative physical phones, real network conditions, or post-deployment verification.
