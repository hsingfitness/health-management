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
- Retailer account is required to order; the retailer page advertises no minimums and free delivery options.
- Public contact: 1800 787 904; contact page: https://www.uhp.com.au/contact
- Retailer signup: https://www.uhp.com.au/retailer/
- Head office shown as 8 Hancock Way, Baringa QLD 4551; ABN 49 107 611 272.
- The site mentions downloadable product lists and marketing assets for business users, but the exact file format and API/CSV feed access are not confirmed.

Ask Unique to provide:
1. Current complete retailer product catalogue with SKU, barcode, brand, pack size and category.
2. Current retailer wholesale price list, GST treatment and price-break rules.
3. Confirmation of standard MOQ, delivery fees/regions and free-delivery thresholds for a new prepay account.
4. Sample catalogue export and whether recurring CSV/XLSX feed or API integration is available.
5. Product data fields, images, marketing asset permissions and update frequency.
6. Product-specific regulatory/quality documents and recall/returns processes.
7. Marketplace listing and drop-shipping/direct fulfilment partnership policy.

### Wholesale Health Food

Publicly confirmed from its official website:
- Online wholesale supplier of food ingredients, herbs, superfoods, nutraceuticals and supplement ingredients.
- Website advertises 700+ ingredients and product-category catalogue.
- Wholesale pricing requires a membership/account.
- Homepage advertises COAs/supporting documentation and third-party purity testing; these claims are not independently verified.
- Public phones: (07) 2000 5784 and (07) 5502 1418; advertised customer-service hours Monday–Friday, 7:00 am–2:00 pm.
- Public email shown on website: orders@wholesalehealthfood.com.au.
- Homepage promotion mentions a $400 minimum order in connection with a membership offer; do not assume this is the standard MOQ without confirmation.
- Website advertises Australia-wide and international shipping; exact freight rates and service levels require confirmation.

Ask Wholesale Health Food to provide:
1. Complete current catalogue export with SKU, barcode, brand, pack size, category and product specifications.
2. Wholesale price list by SKU, GST treatment, membership pricing and volume breaks.
3. Standard MOQ per SKU and minimum order value; clarify whether the advertised $400 threshold is promotional or standard.
4. Freight methods, costs, free-freight thresholds, delivery regions and dispatch lead times.
5. Sample CSV/XLSX file and confirmation of scheduled feeds or API access.
6. COAs, third-party testing scope, product classification and relevant regulatory evidence for each product.
7. Returns, recalls, traceability and product-liability responsibilities.
8. Marketplace resale, drop-shipping and direct-to-customer fulfilment policy.

## Data quality rules

- Store unknown values as unknown/null; never invent prices, MOQ, API availability, or compliance status.
- Store each wholesale quote as a dated supplier offer; do not overwrite historical price evidence.
- Keep product records separate from supplier-specific offers so multiple suppliers can quote the same product.
- Keep supplier products separate from public marketplace products until a human reviewer approves the mapping.
- Do not mark a supplier or product verified solely because a website, brochure, COA claim, or sales email exists.
- Confirm the evidence issuer, scope, product/SKU applicability, validity date and reviewer.
- Do not upload confidential supplier price lists or certificates to the public GitHub repository.
