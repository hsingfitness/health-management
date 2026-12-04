# Product Catalogue Readiness Audit

**Audit date:** 4 December 2026  
**Project:** Health Management  
**Database:** Supabase production catalogue

## Current verified state

- Product records: **23**
- Active products: **0**
- Inactive products: **23**
- Products missing a Stripe Price ID: **23**
- Products missing a Stripe Payment Link: **23**
- All records currently have `content_type = physical`.
- The product schema has no supplier foreign key; supplier provenance is not currently linked to catalogue items.
- No product should be published until its identity, supply source, price, regulatory status, fulfilment details and payment configuration have been checked.

The records are intentionally retained and inactive. No catalogue records were deleted.

## Payment design decisions

1. Marketplace checkout currency is **AUD** for the Australian storefront. Existing numeric price values have not been changed.
2. Marketplace checkout uses Stripe Checkout Sessions with Stripe Price IDs. A separate Stripe Payment Link is **not required** by the current backend flow.
3. Each Stripe Price must be active, one-time, denominated in AUD, and match the catalogue amount exactly before checkout can proceed.
4. Product activation remains blocked unless a Stripe Price ID, Stripe secret key and webhook secret are configured.
5. Keep Stripe in test mode until a test payment, webhook settlement and order verification have passed. Do not expose secret keys in source control or chat.

## Product-by-product readiness review

| Product ID | Current catalogue name | Current price value | Classification to verify | Blocking work |
|---|---|---:|---|---|
| solution-1 | Daily Diet and Exercise Routine | 100.00 | Personalised diet / exercise service or digital plan | Define the actual deliverable, service scope, delivery method, provider qualifications, safety boundaries and refund terms; it is incorrectly marked physical |
| solution-2 | stage 2 | 100.00 | Unknown / placeholder | Replace placeholder name and description with a real, supportable offer or archive it; do not create a Stripe price yet |
| omega-3-fish-oil | Premium Omega-3 Fish Oil | 28.99 | Potential listed complementary medicine | Exact brand, formulation, DHA/EPA amount, pack size, ingredients, warnings, sponsor and ARTG/AUST L or R status; substantiate permitted claims |
| vitamin-d3-5000iu | Vitamin D3 5000 IU | 18.99 | Potential listed complementary medicine | Exact formulation and dose per unit, pack size, warnings, sponsor and ARTG/AUST status; review dose-related safety and claims |
| zinc-selenium-complex | Zinc + Selenium Complex | 22.99 | Potential listed complementary medicine | Exact elemental amounts, formulation, pack size, warnings, sponsor and ARTG/AUST status |
| vegan-protein-blend | Vegan Protein Blend | 39.99 | Food / formulated nutrition product; classification to confirm | Ingredients, nutrition information, allergen and cross-contact information, serving size, pack size, supplier and substantiation for claims |
| magnesium-glycinate-400mg | Magnesium Glycinate 400mg | 24.99 | Potential listed complementary medicine | Clarify whether 400 mg refers to compound or elemental magnesium, exact formulation, dose, warnings, sponsor and ARTG/AUST status |
| organic-ashwagandha | Organic Ashwagandha | 26.99 | Potential listed complementary medicine | Plant species/part, extract ratio and standardisation, dose, warnings, sponsor and ARTG/AUST status; review cortisol/stress claims |
| ginseng-root-extract | Ginseng Root Extract | 32.99 | Potential listed complementary medicine | Species, plant part, extract ratio, dose, warnings, sponsor and ARTG/AUST status; substantiate energy/vitality claims |
| turmeric-curcumin-95 | Turmeric Curcumin 95% | 21.99 | Potential listed complementary medicine | Exact curcuminoid content, formulation, dose, warnings, sponsor and ARTG/AUST status; review anti-inflammatory claims |
| milk-thistle-liver-support | Milk Thistle Liver Support | 19.99 | Potential listed complementary medicine | Species, plant part, extract standardisation, dose, warnings, sponsor and ARTG/AUST status; remove unsupported detoxification/protection claims |
| smart-blood-pressure-monitor | Smart Blood Pressure Monitor | 59.99 | Consumer electronic or medical device; intended purpose decides | Manufacturer, model, intended purpose, validated specifications, instructions, warranty and ARTG status/sponsor if regulated as a medical device |
| continuous-glucose-tracker | Continuous Glucose Tracker | 89.99 | Likely medical-device / IVD-related product; exact type to confirm | Identify exact device and manufacturer; verify intended purpose, Australian ARTG status, sponsor, compatible sensors/consumables and supply permissions before listing |
| sleep-quality-sensor | Sleep Quality Sensor | 49.99 | Consumer wellness device or medical device; intended purpose decides | Exact model, measurement method, claims, manufacturer, data/privacy practices, warranty and ARTG status if applicable |
| body-composition-scale | Body Composition Scale | 44.99 | Consumer wellness device or medical device; intended purpose decides | Exact model, measurement method, accuracy limits, manufacturer, warranty and avoid diagnostic claims unless authorised |
| high-protein-chicken-bowl | High-Protein Chicken Bowl | 14.99 | Prepared food | Actual producer, ingredients, allergens, nutrition information, portion size, food-business details, use-by/storage instructions, chilled delivery controls and delivery area |
| keto-meal-plan-weekly | Keto Meal Plan (Weekly) | 79.99 | Digital nutrition plan / service | Supply the actual seven-day content, define whether personalised, identify qualified author/reviewer, explain limitations, delivery/access period and refund terms; currently marked physical |
| organic-vegetable-box | Organic Vegetable Box | 34.99 | Fresh food / produce box | Supplier and origin evidence, contents/weight, seasonal substitutions, delivery area, frequency, packing and handling, price inclusions and cancellation terms |
| low-sugar-dessert-pack | Low-Sugar Dessert Pack | 18.99 | Packaged or prepared food | Producer, ingredients, nutrition information, allergen declarations, substantiation for low-sugar claim, pack size, storage and use-by details |
| aromatherapy-diffuser-kit | Aromatherapy Diffuser Kit | 36.99 | Consumer device plus essential oils | Exact diffuser model, electrical safety/compliance, oil ingredients and warnings, supplier, pack contents, warranty and shipping details |
| sleep-sound-machine | Sleep Sound Machine | 42.99 | Consumer electronic | Exact model, features, manufacturer, electrical compliance, warranty, power/accessory details and shipping information |
| guided-meditation-app-1yr | Guided Meditation App (1yr) | 49.99 | Digital subscription / licence | Identify app owner and licence rights, what the one-year access includes, activation process, renewal/cancellation rules, platform compatibility and support; currently marked physical |
| stress-relief-journal-set | Stress Relief Journal Set | 16.99 | Physical consumer product | Exact contents, dimensions, materials, supplier, product images, stock, packaging and shipping information |

## Mandatory release gates

### Gate A — Product identity and supply
- Real manufacturer/brand and exact model/formulation.
- Supplier identity and written supply permission.
- SKU/GTIN where applicable, pack size, images and product specifications.
- Stock or fulfilment capacity, dispatch time, shipping zones and returns process.

### Gate B — Australian compliance
- Therapeutic goods: determine classification and verify the exact ARTG entry and sponsor before supply; confirm labels, warnings, indications and evidence for claims.
- Medical devices: determine intended purpose and whether ARTG inclusion is required; verify the exact device, manufacturer and Australian sponsor.
- Food: verify food-business/supplier details, ingredient and nutrition information, allergen declarations, storage and safe delivery controls.
- All products/services: make claims, prices, delivery promises and refund information accurate and supportable under Australian Consumer Law.

### Gate C — Catalogue and payment
- Confirm the selling price is in AUD and whether GST is included.
- Create a Stripe Product and active one-time AUD Price in Stripe test mode.
- Save the resulting Stripe Price ID against the matching catalogue record.
- Verify the Stripe Price amount and currency match the database amount and AUD.
- Configure Render environment variables securely: `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
- Configure Stripe webhook endpoint:
  `https://health-management-llck.onrender.com/api/payments/webhook`
  Listen for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
- Test successful payment, unpaid/failed payment, webhook signature, order settlement and order verification.
- Only then approve and activate that individual product.

## Regulatory and consumer reference links

- TGA — [Listed medicines](https://www.tga.gov.au/products/medicines/listed-medicines)
- TGA — [Supporting claims and indications for listed medicines](https://www.tga.gov.au/resources/guidance/supporting-claims-and-indications-listed-medicines)
- TGA — [Importing and supplying medical devices](https://www.tga.gov.au/products/medical-devices/supply-and-distribution/importing-and-supplying-medical-devices)
- TGA — [Medical device inclusion process](https://www.tga.gov.au/products/medical-devices/application-and-market-authorisation/supply-medical-device/medical-device-inclusion-process)
- FSANZ — [Allergen labelling for food businesses](https://www.foodstandards.gov.au/business/labelling/allergen-labelling)
- ACCC — [False or misleading claims](https://www.accc.gov.au/business/advertising-and-promotions/false-or-misleading-claims)
- ACCC — [Selling online](https://www.accc.gov.au/business/selling-products-and-services/selling-online-including-apps-and-ai-tools)
- ACCC — [Consumer rights and guarantees](https://www.accc.gov.au/business/selling-products-and-services/consumer-rights-and-guarantees)

## Current outcome

The public marketplace remains empty by design. All 23 catalogue records are retained but inactive. Payment code has been updated to use AUD for marketplace orders and to reject Stripe Prices that are inactive, recurring, not AUD, or priced differently from the database. Stripe account connection and secure server-side key configuration are still required before real Stripe Prices can be created and end-to-end payments tested.


## Follow-up checkout and storefront audit — 4 December 2026

### Confirmed safeguards
- Stripe bulk price sync now applies the supplier/product-readiness check before creating or reusing a Stripe Price. Unreviewed physical catalogue entries are skipped with an explanatory error.
- The regression test verifies that an unreviewed physical product cannot create a Stripe Price.
- Backend CI passed after this change, and the latest Render deployment for commit `ba93f7da1294e64b66d01ffb317d5d6211b218ec` is live.
- Render logs show the updated API process completed startup and the service health route at `/` returned HTTP 200.
- The assessment pages were corrected to say that file uploads are not supported. The member-page upsell no longer promises priority support that is not implemented.

### Additional commercial decision required
The assessment-plan checkout is separate from marketplace checkout:
- Backend plan checkout currently charges `plan-member` at USD 200.00 and `plan-vip` at USD 100.00.
- The frontend displays dollar amounts without identifying USD, while the marketplace is explicitly AUD.
- VIP is ranked above Member but currently costs less than Member. This may be intentional, but the displayed offer hierarchy and prices need confirmation.
- Do not silently convert these plan amounts to AUD or change their values. Before enabling plan sales, confirm the intended currency, exact Member/VIP prices, and what each paid tier actually includes.
- The pages and backend currently describe a one-off wellness summary, not a clinical service. Keep that distinction clear.

### Remaining checkout validation
- Verify Render's Stripe key and webhook-secret presence through the authenticated admin integration-status endpoint; never expose secret values.
- Complete a Stripe test-mode purchase and verify the webhook, paid-order settlement and order access flow.
- Confirm GST registration and tax treatment before creating catalogue prices or enabling sales.
- Do not activate any product or switch to Stripe live mode until its individual release gates pass.
