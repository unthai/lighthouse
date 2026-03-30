# UCP (Universal Commerce Protocol) — Scoring Standard
**Version:** 2026-01-11
**Source:** https://ucp.dev/specification/overview/
**Used by:** Project Lighthouse scoring engine + Gemini audit prompt

---

## Overview

UCP is the open standard co-launched by Google & Shopify in early 2026 for agentic commerce.
AI agents use UCP to discover, evaluate, and transact with merchants autonomously.
If a product's data does not satisfy UCP requirements, AI agents will SKIP or ASK — losing sales.

---

## 100-Point Scoring Rubric

### Category A: Structured Data — 25 points

| Check | Points | Field |
|---|---|---|
| ProductGroup wraps all variants | 5 | schema:ProductGroup |
| variesBy declared | 5 | schema:variesBy |
| productGroupID present | 5 | schema:productGroupID |
| aggregateRating present | 5 | schema:aggregateRating |
| brand declared | 5 | schema:brand |

### Category B: Product Identifiers — 15 points

| Check | Points | Field |
|---|---|---|
| GTIN per variant | 10 | schema:gtin14 |
| SKU per variant | 5 | schema:sku |

### Category C: AI Semantic Context — 30 points (highest weight)

| Check | Points | Field |
|---|---|---|
| ucp:useCaseContext | 10 | UCP vocab |
| ucp:careInstructions | 8 | UCP vocab |
| ucp:fitGuidance | 7 | UCP vocab |
| ucp:temperatureRange | 5 | UCP vocab |

### Category D: Shipping — 15 points

| Check | Points | Field |
|---|---|---|
| OfferShippingDetails on every Offer | 8 | schema:shippingDetails |
| deliveryTime with min/max | 4 | schema:deliveryTime |
| priceValidUntil on Offer | 3 | schema:priceValidUntil |

### Category E: Returns — 10 points

| Check | Points | Field |
|---|---|---|
| hasMerchantReturnPolicy | 6 | schema:hasMerchantReturnPolicy |
| returnMethod specified | 4 | schema:returnMethod |

### Category F: UCP Infrastructure — 5 points

| Check | Points | Field |
|---|---|---|
| /.well-known/ucp manifest | 3 | UCP protocol |
| /llms.txt present | 2 | llms.txt standard |

---

## Severity

- **CRITICAL** (8+ pts): Agent refuses to transact without this
- **HIGH** (5-7 pts): Agent asks follow-up questions, may abandon
- **MEDIUM** (3-4 pts): Reduces confidence, lowers AI search ranking
- **LOW** (1-2 pts): Optimization, improves discoverability

---

## Required Metafields

| Metafield Key | Namespace | Type |
|---|---|---|
| use_case_context | ucp | multi_line_text_field |
| care_instructions | ucp | multi_line_text_field |
| fit_guidance | ucp | multi_line_text_field |
| temperature_range | ucp | single_line_text_field |
| sustainability | ucp | multi_line_text_field |

---

## UCP Manifest Template (/.well-known/ucp)

```json
{
  "ucp": {
    "version": "2026-01-11",
    "services": {
      "dev.ucp.shopping": {
        "version": "2026-01-11",
        "spec": "https://ucp.dev/specification/overview",
        "rest": {
          "schema": "https://ucp.dev/services/shopping/rest.openapi.json",
          "endpoint": "https://your-store.myshopify.com/apps/ucp/v1"
        }
      }
    },
    "capabilities": [
      {
        "name": "dev.ucp.shopping.checkout",
        "version": "2026-01-11",
        "spec": "https://ucp.dev/specification/checkout",
        "schema": "https://ucp.dev/schemas/shopping/checkout.json"
      }
    ]
  },
  "payment": { "handlers": [] },
  "signing_keys": []
}
```

---

## AI Shopper Persona Definitions

### 1. Budget Traveler
Query: "Find affordable [item] for [travel scenario]"
Must-have: price, weight, durability context, use case, shipping info, return policy

### 2. Sustainable Shopper
Query: "Find ethically-made [item] from sustainable materials"
Must-have: material composition, certifications, origin country

### 3. Tech Enthusiast
Query: "Find [item] with [specific technical spec]"
Must-have: technical descriptions, measurable specs, temperature range

### 4. Gift Buyer
Query: "Gift for [person] — suitable, what size, easy returns?"
Must-have: size guide, occasion context, return policy

### 5. Accessibility-Focused
Query: "Easy to wear, sensory-friendly, simple care"
Must-have: fabric texture, care instructions, fit guidance
