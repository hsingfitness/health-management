# Health Management — Supplier and Product Verification Standard

**Status:** Internal operating procedure  
**Applies to:** Australian suppliers, wholesalers, distributors, manufacturers, imported goods and products considered for the Health Management marketplace.

## 1. Purpose

This procedure separates three different decisions:

1. **Supplier identity checked** — the legal/business identity and contact channel have been cross-checked.
2. **Supplier relationship verified** — the supplier has demonstrated that it is the manufacturer, brand owner, importer or an authorised distributor for the products offered.
3. **Individual product approved** — the exact product, claims, labelling, regulatory status, commercial terms and fulfilment arrangements have been reviewed.

Passing one level does not automatically pass the next. A genuine business can still offer a product that is unsuitable, non-compliant, incorrectly described or not authorised for resale.

## 2. Supplier identity checks

Record the evidence and date for each check.

- Obtain the supplier's legal entity name, trading name (if different), ABN and, where relevant, ACN.
- Search the ABN on [ABN Lookup](https://abr.business.gov.au/). Check that the ABN is active and compare the entity name, state/location and GST registration details with the supplier's documents.
- Where the supplier is a company, cross-check its company name and ACN on [ASIC registers](https://www.asic.gov.au/online-services/search-asic-registers/).
- Compare the website domain, published phone number, email domain, invoice details and bank-account beneficiary name. Independently call a published business number if payment or account changes are requested.
- Ask for a current wholesale account application, trade references where appropriate, and a sample tax invoice or formal quotation.
- Confirm that the person communicating with Health Management is authorised to discuss wholesale supply.

**Important:** an active ABN or ASIC entry is an identity cross-check, not proof of product quality, solvency, authorisation to distribute a brand or regulatory compliance. ABN Lookup itself notes that its public information may not always be complete or current.

## 3. Supply authority and provenance

Request and retain, as appropriate:

- Written confirmation of whether the supplier is the manufacturer, brand owner, importer or authorised distributor.
- Brand-owner authorisation or distribution evidence where the supplier is not the brand owner.
- Manufacturer name and manufacturing country.
- Product catalogue issued by the supplier, with a date/version.
- Product SKU, barcode/GTIN, exact product name, pack size and model/formulation.
- Written permission to use product images, descriptions and brand assets on the Health Management website.
- Recall, complaint, returns and product traceability contact process.

Do not infer authorisation from a product appearing on a wholesaler's website.

## 4. Product-specific checks

### Complementary medicines and supplements

For products regulated as therapeutic goods in Australia:

- Identify the exact ARTG entry and AUST L / AUST L(A) / AUST R number, where applicable.
- Search the [TGA Australian Register of Therapeutic Goods (ARTG)](https://www.tga.gov.au/resources/artg).
- Match the ARTG entry to the exact product name, sponsor and dosage form; do not rely only on a similar brand or ingredient.
- Obtain the current label, ingredients, directions, warnings, pack size and sponsor details.
- Check that website claims do not go beyond permitted indications or available evidence.
- Escalate uncertain classification, advertising or import questions for specialist regulatory review.

An ARTG search result is not a blanket endorsement of every marketing claim or every batch.

### Food and beverages

- Obtain the ingredient list, allergen declaration, nutrition information panel and country-of-origin information where required.
- Confirm storage conditions, shelf life, batch/lot traceability and recall contact.
- For chilled/frozen products, confirm the temperature-controlled transport, delivery area and handover process.
- Check applicable requirements under the [Food Standards Australia New Zealand (FSANZ) Code](https://www.foodstandards.gov.au/food-standards-code).

### Medical devices and health monitors

- Identify the exact manufacturer, model, intended purpose, accessories and software/app requirements.
- Determine whether the product is a medical device under Australian law.
- Where ARTG inclusion is required, verify the exact device and responsible sponsor in the ARTG.
- Obtain instructions for use, safety warnings, warranty, servicing and recall arrangements.
- Do not market a general wellness device as diagnosing, preventing, monitoring or treating disease unless its regulatory status and intended purpose support that claim.

### Cosmetics, personal care and other goods

- Obtain complete ingredients/materials, manufacturer/importer details, warnings and product specifications.
- Check applicable Australian consumer, product-safety, electrical and chemical requirements for the exact product category.
- For electrical products, request relevant Australian compliance evidence and model-specific documentation.

## 5. Commercial and fulfilment checks

Record supplier-confirmed details, not estimates:

- Wholesale price, currency and whether GST is included.
- Quote/catalogue date and validity period.
- Minimum order quantity (MOQ) and minimum order value.
- Order unit, carton quantity and price breaks.
- Freight cost, delivery regions, lead time and dispatch location.
- Stock availability and how often stock data is updated.
- Dropshipping/direct fulfilment availability, packaging and returns process.
- Damaged, expired, recalled or short-dated stock policy.
- Payment terms, credit terms and bank details verified through an independent channel.

Supplier prices imported from a CSV remain **unconfirmed** until the supplier confirms them in writing.

## 6. Evidence record to keep in the admin system

For every supplier, record:

- Legal entity and ABN/ACN (in internal notes or approved fields).
- Official website and source URL.
- Date checked and staff member who checked it.
- Supplier role and evidence of brand/distribution authority.
- Public business contact and wholesale portal.
- Verification decision, reason and unresolved issues.
- Next review date.

For every product, record:

- Exact product identity, SKU/GTIN, model/formulation and pack size.
- Product type and applicable regulatory identifier.
- Label/specification documents and their dates.
- Regulatory check result and source.
- Approved product claims and prohibited/unsubstantiated claims.
- Confirmed supplier offer, GST basis, MOQ and delivery terms.
- Product approval decision and reviewer/date.

Do not upload customer health information into supplier records. Supplier records are business records only.

## 7. Decision states

Use the following conservative interpretation:

- **Unverified / researching:** lead identified; evidence incomplete.
- **Pending evidence:** supplier has been contacted; required documents not yet received.
- **Verified supplier:** identity and supply authority checks passed for the stated scope.
- **Rejected:** material identity, authority, integrity or compliance concern; record the reason.
- **Product not assessed:** product imported or recorded but not reviewed.
- **Product under review:** documents received; assessment incomplete.
- **Product approved:** all required product, regulatory, commercial and fulfilment checks passed for the intended sale.
- **Offer unconfirmed:** price or terms imported/received but not reconfirmed.
- **Offer confirmed:** supplier has confirmed the exact terms in writing and the confirmation date is recorded.

A supplier verification decision does not automatically approve any of its products. Product approval must be specific to the exact SKU/model and intended market.

## 8. Release gate before a product is sold

Do not activate a marketplace product until all applicable checks pass:

1. Exact product identity and source established.
2. Supplier identity and supply authority verified.
3. Product regulatory classification and required evidence checked.
4. Label, ingredients/specifications, warnings and marketing claims reviewed.
5. Wholesale cost, GST basis, retail price and margin approved.
6. Stock, delivery, returns and recall arrangements confirmed.
7. Customer-facing product page is accurate and not misleading.
8. Stripe one-time AUD price matches the approved retail price.
9. Test checkout, webhook settlement and order fulfilment process have been tested.
10. A responsible reviewer records the approval.

If any required item is missing, keep the product inactive.

## 9. Official verification resources

- [ABN Lookup](https://abr.business.gov.au/)
- [ASIC — Search ASIC registers](https://www.asic.gov.au/online-services/search-asic-registers/)
- [TGA — Australian Register of Therapeutic Goods](https://www.tga.gov.au/resources/artg)
- [FSANZ — Food Standards Code](https://www.foodstandards.gov.au/food-standards-code)
- [ACCC — Product safety](https://www.productsafety.gov.au/)

These resources support checks; they do not replace legal, tax, clinical or specialist regulatory advice where required.

## 10. Review

Re-check supplier identity and key product evidence when a supplier changes legal entity, bank details, manufacturer, brand authority, product formulation, label, ARTG details, price terms or fulfilment arrangements. Keep a dated record of every material change.
