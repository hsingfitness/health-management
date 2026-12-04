# Supplier Data Request Checklist — Health Management v1

## Purpose

Collect comparable supplier, product-catalogue, wholesale-pricing, fulfilment, and integration data. Treat supplier statements as unverified until the relevant evidence is reviewed.

## Required supplier-level data

- Supplier ID (generated internally)
- Legal company name, trading name, ABN/ACN, registered/business address
- Public business contact, account manager or partnership team, phone, email, official contact URL
- Supplier role: manufacturer, brand owner, importer, distributor, wholesaler, or other
- Product categories and brands represented
- Supplier portal URL and whether a trade account is required
- Catalogue access method: public, account portal, file on request, API, or unavailable
- API availability: yes/no/unknown; documentation, authentication method, rate limits, update frequency
- CSV/XLSX availability: yes/no/unknown; sample file, field definitions, update frequency
- Partnership status and next action
- Regulatory and quality evidence scope, reviewer, evidence URL/document, checked date, outcome

## Required product-level data

- Supplier SKU and barcode/GTIN
- Product name, brand, category, pack size, variant
- Product description and product URL
- Ingredients/materials, allergens, warnings, storage and shelf-life information as relevant
- Product type: food, complementary medicine, cosmetic, medical device, or other
- Regulatory identifier and product-specific evidence where applicable
- Product image and permission/usage terms
- Availability and stock-update method

## Required offer-level data

- Wholesale unit price and currency
- GST included/excluded
- Unit of measure and pack/carton quantity
- Minimum order quantity (MOQ)
- Minimum order value
- Price breaks / volume tiers
- Price validity dates and date last confirmed
- Delivery method, regions, freight charges and free-freight thresholds
- Dispatch lead time and stock availability
- Returns, damaged goods, recalls and complaint handling
- Drop-shipping or direct-to-customer fulfilment availability
- Payment terms, credit/prepayment requirements and account approval process

## Supplier-specific research snapshot

### Unique Health Products

Publicly confirmed from its official website:
- Australian B2B wholesale distributor of natural, free-from, organic, plant-based, sports nutrition, supplement and eco-friendly products.
- Retailer page describes access to 4,200+ products and 230+ brands.
- Retailer signup offers prepaid or credit account routes. The retailer page advertises no order minimum and free-delivery options; the official FAQ clarifies that delivery costs may apply.
- Credit account eligibility is described as average spend of $500+ per month plus three current trade references; prepaid is the alternative for applicants who do not meet that credit threshold.
- Public contact: 1800 787 904; contact page: https://www.uhp.com.au/contact
- Retailer signup: https://www.uhp.com.au/retailer/
- Head office shown as 8 Hancock Way, Baringa QLD 4551; ABN 49 107 611 272.
- The official website says the full product list and marketing assets can be downloaded through Business Support; exact file format, whether wholesale prices are included, and API/CSV feed access remain unconfirmed.

Ask Unique to provide:
1. Current complete retailer product catalogue with SKU, barcode, brand, pack size and category.
2. Current retailer wholesale price list, GST treatment and price-break rules.
3. Confirmation of delivery fees/regions and free-delivery thresholds for a new prepay account, plus any SKU-level carton multiples (the FAQ states no order minimum and delivery costs may apply).
4. Sample downloadable product list, file format, whether it includes SKU-level wholesale prices, and whether recurring CSV/XLSX feed or API integration is available.
5. Product data fields, images, marketing asset permissions and update frequency.
6. Product-specific regulatory/quality documents and recall/returns processes.
7. Marketplace listing and drop-shipping/direct fulfilment partnership policy.

### Wholesale Health Food

Publicly confirmed from its official website:
- Online wholesale supplier of food ingredients, herbs, superfoods, nutraceuticals and supplement ingredients.
- Current wholesale-enquiries page advertises access to 1,000+ products; the homepage describes 700+ ingredients in a separate catalogue statement.
- Wholesale pricing requires a membership/account; free membership is advertised.
- Homepage advertises COAs/supporting documentation and third-party purity testing; these claims are not independently verified.
- Public phones: (07) 2000 5784 and (07) 5502 1418; advertised customer-service hours Monday–Friday, 7:00 am–2:00 pm.
- Public email shown on website: orders@wholesalehealthfood.com.au.
- Current wholesale-enquiries page explicitly advertises no monthly minimum spend and a $400 minimum per order. Confirm whether the minimum is calculated before/after freight and GST and whether any exceptions apply.
- Website advertises Australia-wide and international shipping; exact freight rates and service levels require confirmation.

Ask Wholesale Health Food to provide:
1. Complete current catalogue export with SKU, barcode, brand, pack size, category and product specifications.
2. Wholesale price list by SKU, GST treatment, membership pricing and volume breaks.
3. MOQ per SKU, carton multiples and how the advertised $400 minimum per order is calculated (before/after freight and GST).
4. Freight methods, costs, free-freight thresholds, delivery regions and dispatch lead times.
5. Sample CSV/XLSX file and confirmation of scheduled feeds or API access.
6. COAs, third-party testing scope, product classification and relevant regulatory evidence for each product.
7. Returns, recalls, traceability and product-liability responsibilities.
8. Marketplace resale, drop-shipping and direct-to-customer fulfilment policy.

## Official source links checked 2026-12-04

- Unique retailer signup: https://www.uhp.com.au/retailer/
- Unique FAQ: https://www.uhp.com.au/faqs
- Unique downloadable product list information: https://www.uhp.com.au/industry-insights/uniques-new-website
- Wholesale Health Food account terms: https://wholesalehealthfood.com.au/wholesale-enquiries/
- Wholesale Health Food contact: https://wholesalehealthfood.com.au/contacts/

## Data quality rules

- Store unknown values as unknown/null; never invent prices, MOQ, API availability, or compliance status.
- Store each wholesale quote as a dated supplier offer; do not overwrite historical price evidence.
- Keep product records separate from supplier-specific offers so multiple suppliers can quote the same product.
- Keep supplier products separate from public marketplace products until a human reviewer approves the mapping.
- Do not mark a supplier or product verified solely because a website, brochure, COA claim, or sales email exists.
- Confirm the evidence issuer, scope, product/SKU applicability, validity date and reviewer.
- Do not upload confidential supplier price lists or certificates to the public GitHub repository.
