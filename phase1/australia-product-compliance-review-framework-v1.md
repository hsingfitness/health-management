# Australian Product Compliance Review Framework — Health Management v1

**Review date:** 4 December 2026  
**Scope:** Internal operational checklist for marketplace supplier onboarding and product listing review.  
**Important:** This is a screening workflow, not legal advice, a regulatory determination, or proof that any supplier/product is compliant. Classification and launch decisions should be reviewed by a suitably qualified Australian regulatory adviser where the product or claims are uncertain.

## 1. Core rule

Do not classify a product from its supplier category name alone. Determine the Australian regulatory pathway from its intended purpose, ingredients/composition, presentation, directions, and claims.

A product marketed as a cosmetic may be a therapeutic good if its intended use or claims are therapeutic. AICIS notes that the primary use, ingredients and claims help determine whether a product is a cosmetic or therapeutic good.

Official guidance:
- AICIS — Cosmetics and therapeutics: https://www.industrialchemicals.gov.au/cosmetics-and-soap/cosmetics-and-therapeutics
- AICIS — Is my product a cosmetic?: https://www.industrialchemicals.gov.au/cosmetics-and-soap/my-product-cosmetic

## 2. Complementary medicines and other therapeutic goods

Before a complementary medicine is considered ready for an Australian marketplace listing:

1. Record the exact product name, formulation, dosage form, pack size, active ingredients, sponsor and manufacturer from the actual product label and supplier documentation.
2. Obtain the claimed AUST L, AUST L(A) or AUST R / ARTG identifier from the supplier.
3. Search the identifier and product in the public ARTG. Check that the entry is current and that the product name, formulation, sponsor and manufacturer are consistent with the item being supplied.
4. Save the ARTG public summary or other official evidence, the date checked, and the reviewer.
5. Compare the online product title, description, images, directions, warnings and every health claim with the ARTG entry and the actual label.
6. Do not create or embellish therapeutic indications. Claims on the marketplace website are advertising and must be consistent with the ARTG entry and applicable advertising requirements.
7. Keep evidence supporting claims and any relevant product quality documents. A supplier statement or a certificate alone does not prove the product's regulatory status.

TGA notes:
- Listed medicines must be entered in the ARTG before supply unless an exemption applies.
- Listed medicines are not individually assessed by the TGA for safety, quality and efficacy before supply; sponsors have certification obligations.
- Advertising includes websites and online promotional material. Claims must be truthful, substantiated and consistent with the ARTG entry.

Official guidance:
- ARTG overview: https://www.tga.gov.au/products/regulations-all-products/about-australian-register-therapeutic-goods-artg
- ARTG search: https://www.tga.gov.au/products/regulations-all-products/about-australian-register-therapeutic-goods-artg/searching-australian-register-therapeutic-goods-artg
- Listed medicines: https://www.tga.gov.au/products/medicines/listed-medicines
- Listed medicine labelling and advertising: https://www.tga.gov.au/products/medicines/listed-medicines/labelling-and-advertising
- TGA advertising requirements: https://www.tga.gov.au/products/regulations-all-products/advertising/applying-advertising-code/general-requirements-advertising-therapeutic-goods-public

**System control:** A supplier product classified as `complementary_medicine` cannot support activation of a physical marketplace listing unless its review status is `verified_for_scope` and a regulatory identifier is recorded. The system records the identifier but does not automatically verify it against the ARTG; a human reviewer must perform and record that check.

## 3. Foods, ingredients and food supplements

For products classified as food:

1. Obtain the full ingredient list, allergen information, pack size, storage conditions, shelf life and supplier/manufacturer details.
2. Check the applicable Food Standards Code requirements for the type of food and its presentation.
3. Check the ingredient statement and allergen declarations against current Australian requirements, including the plain English allergen declaration format where applicable.
4. If the listing makes a nutrition or health claim, check that it complies with Standard 1.2.7 and that the required scientific substantiation exists.
5. Do not describe a food as treating, preventing or curing a disease unless the product's regulatory classification and legal pathway support that claim.
6. Keep the supplier's current specification, label images, batch/lot traceability information and evidence of claim substantiation.

Official guidance:
- FSANZ labelling: https://www.foodstandards.gov.au/business/labelling
- FSANZ allergen labelling for food businesses: https://www.foodstandards.gov.au/business/labelling/allergen-labelling
- FSANZ nutrition, health and related claims: https://www.foodstandards.gov.au/business/labelling/nutrition-health-and-related-claims

## 4. Cosmetics and personal-care products

For products classified as cosmetics:

1. Confirm that the intended purpose and claims are genuinely cosmetic rather than therapeutic.
2. If Health Management or its supply chain imports or manufactures the cosmetic ingredients/products, determine whether AICIS registration and ingredient introduction obligations apply. Reselling a product already purchased in Australia is a different situation from importing or manufacturing it.
3. Obtain ingredient lists, supplier/manufacturer details, product safety information and compliant cosmetic ingredient labelling.
4. Check applicable consumer product safety, ingredient labelling and Poisons Standard requirements.
5. If the product claims to prevent, diagnose, cure or alleviate disease, stop the cosmetic pathway and assess whether it is a therapeutic good.

Official guidance:
- AICIS cosmetics and soap: https://www.industrialchemicals.gov.au/cosmetics-and-soap
- AICIS personal-care and cosmetic product obligations: https://www.industrialchemicals.gov.au/cosmetics-and-soap/personal-care-skincare-make-and-other-cosmetic-products
- AICIS labelling, SDS and packaging: https://www.industrialchemicals.gov.au/help-and-guides/labelling-sds-and-packaging

## 5. Medical devices

For products classified as medical devices:

1. Confirm the product's intended purpose, model/version, manufacturer, sponsor and device classification.
2. Obtain the ARTG inclusion details where required, or a documented regulatory basis for any claimed exemption.
3. Check the ARTG entry and ensure the listing description, claims, instructions, warnings and intended purpose are consistent.
4. Obtain instructions for use, applicable safety information, warranty and recall/incident contact details.
5. Do not imply diagnosis, monitoring accuracy or clinical performance beyond the documented intended purpose and evidence.

Official starting point:
- ARTG overview and search: https://www.tga.gov.au/products/regulations-all-products/about-australian-register-therapeutic-goods-artg

## 6. Marketplace advertising and consumer law

Every product page is part of the sales and advertising process. Before publication, check:

- Product title, images, descriptions, ingredients, specifications, price, stock status and delivery claims are accurate and current.
- Health and performance claims are supported by evidence and match the product's legal classification.
- AI-generated copy has been reviewed by a human and does not invent efficacy, safety, certification, country-of-origin or quality claims.
- Required warnings and important product information are clearly displayed.
- Refund, returns, delivery and contact information are consistent with actual business practices.

Official guidance:
- ACCC — Selling online, including apps and AI tools: https://www.accc.gov.au/business/selling-products-and-services/selling-online-including-apps-and-ai-tools
- ACCC — False or misleading claims: https://www.accc.gov.au/business/advertising-and-promotions/false-or-misleading-claims

## 7. Evidence record required for every SKU

Keep a restricted, versioned evidence record containing:

- Supplier identity and verification outcome
- Supplier SKU, barcode/GTIN, product name, brand and pack size
- Product classification and reason for classification
- Full product label and current product images
- Ingredients, allergens, warnings, directions and storage/shelf-life details
- ARTG/AICIS/food-standard evidence as applicable
- Claims shown on the proposed marketplace listing and the evidence supporting them
- COA or test report where relevant, including issuer, scope, batch/lot and date
- Recall, complaint, traceability and returns contacts
- Reviewer, review date, source links and next review date

A supplier's website statement that products are tested, certified, natural, organic or compliant is a supplier claim until the relevant SKU-specific evidence is examined.

## 8. Release decision

Use these internal outcomes:

- **Not assessed:** classification and evidence review has not started.
- **Evidence requested:** supplier documents or identifiers are missing.
- **Partially checked:** some evidence has been examined, but one or more required checks remain.
- **Verified for scope:** a named reviewer has checked the evidence for this specific SKU and the intended marketplace presentation.
- **Not applicable:** a reviewer has documented why a particular regulatory item does not apply; this must not be used as a shortcut around an unknown classification.

Only after supplier verification, product-specific regulatory review, accurate listing content, a current confirmed wholesale offer, fulfilment readiness and payment configuration are complete should a physical product be considered for activation.

## 9. Current Health Management position

As checked on 4 December 2026:
- The two supplier records are still research leads and are not verified.
- No supplier catalogue SKUs or wholesale offers have been imported.
- All 23 existing marketplace products remain inactive.
- No existing marketplace product has a Stripe Price ID.
- The product table does not currently store an independent currency field, so AUD price creation is now blocked unless a super-admin explicitly confirms that each displayed catalogue price is intended to be AUD.
- The application stores supplier regulatory identifiers but does not automatically verify them against TGA, FSANZ or AICIS sources.

This means no existing physical product should be treated as approved for sale yet.
