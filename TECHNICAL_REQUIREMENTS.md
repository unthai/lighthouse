# Shopify AI Readiness Audit Tool — Technical Requirements

---

## 1. Core Data to Audit

### Product-Level Checks

#### GTIN/UPC Validation
```
Check for each variant:
- GTIN present? (Boolean)
- GTIN format valid? (12-14 digits, numeric only)
- GTIN unique across all variants? (No duplicates)
- For non-branded/handmade products: identifier_exists = FALSE set? (Boolean)

Metrics to calculate:
- GTIN completion % (products with valid GTIN / total variants)
- Category breakdown (GTINs by product category)
- Industry benchmark: 95%+ = excellent, 80-94% = good, 60-79% = needs work, <60% = critical
```

#### SKU Validation
```
Check for each variant:
- SKU present? (Non-empty string)
- SKU unique? (No duplicates within product)
- SKU consistent? (Not changing between syncs)

Metrics:
- SKU completion % (variants with SKU / total)
- Duplicate SKU count
- Last 5 duplicates (for manual review)
```

#### Title & Description
```
Check each product:
- Title length: 30-70 characters? (Less = incomplete, more = truncated)
- Title includes: Brand + Type + Key attribute?
  - Example: "Lululemon Align Pant 25in Black" (good)
  - Bad: "Premium Yoga Pants" (too vague)
- Description: Present and >50 chars? (Empty = AI can't parse)
- Description avoids vague superlatives?
  - Bad: "Premium," "High-quality," "Beautiful"
  - Good: "Natural rubber," "5mm thick," "Non-slip surface"

Metrics:
- Title quality score (1-5)
- Description completeness (%)
- Vague adjective detection (count of problematic words)
```

#### Images
```
Check for each product:
- Primary image present? (Boolean)
- Image size: 800x800+ pixels? (Boolean)
- Multiple images? (Count, ideal: 3+)
- Alt text present? (For accessibility + AI)

Metrics:
- Image completeness % (products with 800x800+ / total)
- Average images per product
- Alt text coverage %
```

#### Structured Data (JSON-LD)
```
Check product page source:
- Product schema present? (Boolean, look for <script type="application/ld+json">)
- Schema type correct? (Product vs ProductGroup vs Offer)
- Required fields present?
  - name, description, image[], offers
  - offers[].price, offers[].priceCurrency, offers[].availability
  - brand, sku, gtin (when applicable)
  - url (canonical product link)
- Schema.org validity? (Valid JSON, proper @context, valid enums)
- ProductGroup used for variants? (Boolean)
  - Should use ProductGroup when variants exist
  - Check hasVariant[] or aggregateOffer

Metrics:
- Schema completeness score (%)
- ProductGroup vs Product usage (%)
- Schema validity errors (count)
```

#### Pricing & Availability
```
Check each variant:
- Price present? (Non-empty, numeric)
- Price valid? (>0, reasonable for category)
- Currency specified? (USD, EUR, GBP, etc.)
- Availability status present? (InStock, OutOfStock, PreOrder, Discontinued)
- Availability matches inventory count? (In-stock flag vs. 0 inventory = conflict)

Metrics:
- Price coverage %
- Currency consistency (all products same currency?)
- Availability accuracy (spot-check: flag if in-stock but inventory=0)
```

### Store-Level Checks

#### Inventory Sync Freshness
```
Query Shopify API:
- Last product update timestamp (per product)
- Calculate: Current time - Last update = Age
- Measure max, min, average age

Benchmarks:
- <1 hour: Excellent (real-time)
- 1-6 hours: Good
- 6-24 hours: Acceptable
- >24 hours: Poor
- >7 days: Critical

Metrics:
- % products updated in last hour
- % products updated in last 24 hours
- Average product age (hours)
- Products not updated in >7 days (count + list)
```

#### API Response Time
```
Measure Shopify Admin API latency:
- Query endpoint: GET /admin/api/2024-01/products.json?limit=50
- Measure response time (ms)
- Repeat 5x, calculate: min, max, average
- Test pagination (does latency increase with product count?)

Thresholds:
- <200ms: Excellent
- 200-500ms: Good
- 500-1000ms: Acceptable
- >1000ms: Poor (AI agents may skip)

Metrics:
- Average response time (ms)
- 95th percentile latency
- Any timeouts? (Count)
```

#### UCP Manifest
```
Query: GET /.well-known/ucp

Check:
- HTTP 200 response? (Boolean)
- Valid JSON? (Boolean)
- Required fields present?
  - merchant (name, contact info)
  - capabilities (lists what store supports)
  - endpoints (REST API URLs for products, checkout, etc.)
  - paymentMethods (accepted payment methods)
- Endpoints reachable? (Test GET /api/products, etc.)

Metrics:
- Manifest exists (Boolean)
- Manifest valid (Boolean)
- Endpoints reachable (% of declared endpoints responding)
```

### Category-Specific Checks

#### By Product Category
```
Correlate completeness by category:
- Electronics: Check more for tech specs
- Apparel: Check for size, material, color
- Food: Check for ingredients, allergens, nutrition
- Beauty: Check for ingredients, certifications
- Furniture: Check for dimensions, materials, assembly

Metrics per category:
- GTIN completion %
- Attribute completion %
- Image quality %
- Price accuracy (are prices reasonable for category?)
```

---

## 2. Audit Scoring System

### Overall Store Score (0-100)

```
Weight calculation:
- GTIN completeness: 25%
- Attribute completeness: 25%
- Inventory freshness: 15%
- Schema validity: 15%
- Image quality: 10%
- API performance: 10%
---
Total: 100%

Grade mapping:
95-100: A (Agentic-Ready)
85-94:  B (Good, needs minor fixes)
75-84:  C (Needs work)
60-74:  D (Significant gaps)
<60:    F (Critical issues)
```

### Scorecard by Component

```
1. GTIN Completeness
   Score = (products with valid GTIN / total products) × 25

2. Attribute Completeness
   Score = (avg attributes per product / required attributes) × 25
   Required per category:
   - All: name, description, price, image, availability
   - Branded: GTIN, brand, SKU
   - Apparel: size, color, material
   - Electronics: specifications, certifications

3. Inventory Freshness
   Score = (products updated in <24h / total products) × 15
   Penalty if max age >7 days: -5 points

4. Schema Validity
   Score = (valid schema % ) × 15
   Deduct for: missing fields, wrong types, invalid enums

5. Image Quality
   Score = (800x800+ images %) × 10

6. API Performance
   Score = (response time <1000ms %) × 10
```

---

## 3. Audit Report Structure

### Scan Results JSON
```json
{
  "store_id": "gid://shopify/Shop/123456",
  "store_name": "Example Shopify Store",
  "scan_timestamp": "2026-03-15T10:30:00Z",
  "scan_duration_seconds": 45,

  "overall_score": 72,
  "grade": "C",
  "agentic_ready": false,
  "uc_ready": false,
  "acp_ready": false,

  "audit_results": {
    "gtin": {
      "completeness_percent": 48,
      "status": "critical",
      "total_variants": 2104,
      "variants_with_gtin": 1012,
      "variants_missing_gtin": 876,
      "variants_invalid_format": 216,
      "top_missing_products": [
        {"product_id": "123", "title": "Yoga Mat", "missing_count": 3},
        ...
      ]
    },
    "skus": {
      "completeness_percent": 92,
      "status": "good",
      "duplicate_skus": 5,
      "duplicates": [
        {"sku": "YM-001", "product_count": 2, "products": ["Yoga Mat Black", "Yoga Mat Blue"]}
      ]
    },
    "titles": {
      "avg_length": 62,
      "too_short_count": 12,
      "too_long_count": 34,
      "vague_superlatives": 89,
      "quality_score": 3.2,
      "examples_good": ["Lululemon Align Pant 25in Black"],
      "examples_bad": ["Premium Yoga Pants"]
    },
    "descriptions": {
      "completeness_percent": 78,
      "status": "good",
      "missing_count": 456,
      "avg_length": 128,
      "vague_words": ["premium", "quality", "beautiful"],
      "vague_count": 234
    },
    "images": {
      "completeness_percent": 65,
      "status": "needs_work",
      "products_800x800_plus": 1365,
      "products_undersized": 739,
      "avg_images_per_product": 1.8,
      "alt_text_coverage_percent": 42,
      "undersized_products": [
        {"product_id": "456", "title": "...", "size": "600x600"}
      ]
    },
    "structured_data": {
      "schema_present_percent": 89,
      "status": "good",
      "valid_schemas": 1891,
      "invalid_schemas": 123,
      "productgroup_usage_percent": 34,
      "productgroup_recommended_percent": 78,
      "schema_errors": [
        {"product_id": "789", "error": "missing offers[].availability", "severity": "high"}
      ]
    },
    "pricing_availability": {
      "price_completeness_percent": 96,
      "availability_completeness_percent": 94,
      "status": "good",
      "currency_consistency": true,
      "inconsistencies": [
        {"product_id": "101", "issue": "InStock but inventory=0"}
      ]
    },
    "inventory_sync": {
      "avg_age_hours": 8.5,
      "max_age_hours": 156,
      "status": "acceptable",
      "updated_last_hour_percent": 34,
      "updated_last_24h_percent": 78,
      "not_updated_7days_count": 12,
      "products_never_updated": [
        {"product_id": "202", "title": "Old Product", "last_update": null}
      ]
    },
    "api_performance": {
      "avg_response_time_ms": 450,
      "status": "good",
      "p95_latency_ms": 890,
      "timeouts_count": 0,
      "requests_under_200ms": 60,
      "requests_200_500ms": 30,
      "requests_500_1000ms": 8,
      "requests_over_1000ms": 2
    },
    "ucp_manifest": {
      "manifest_exists": false,
      "manifest_valid": null,
      "status": "not_implemented",
      "endpoints_reachable": 0,
      "recommendation": "UCP manifest required for Google AI Mode integration"
    }
  },

  "action_plan": [
    {
      "priority": 1,
      "severity": "critical",
      "issue": "GTIN Missing on 876 variants",
      "impact": "Products invisible to ChatGPT, Gemini, Perplexity",
      "estimated_fix_time_hours": 8,
      "steps": [
        "Export products missing GTIN",
        "Look up GTIN via GS1 database or supplier",
        "Bulk import back to Shopify",
        "Verify with audit tool (rerun GTIN check)"
      ],
      "tools_available": ["shopify_bulk_editor", "gtin_lookup_api"]
    },
    {
      "priority": 2,
      "severity": "high",
      "issue": "Invalid GTIN Format on 216 variants",
      "impact": "Won't sync to Google Merchant Center or AI agents",
      "estimated_fix_time_hours": 4,
      "steps": [
        "Run audit's GTIN format validator",
        "Export invalid GTINs",
        "Manual review + correction",
        "Bulk import",
        "Rerun validation"
      ]
    },
    {
      "priority": 3,
      "severity": "high",
      "issue": "ProductGroup Schema Not Used (78% of multi-variant products)",
      "impact": "AI agents can't understand variant relationships",
      "estimated_fix_time_hours": 3,
      "steps": [
        "Edit theme JSON-LD (or update structured_data filter)",
        "Use ProductGroup when variants > 1",
        "Test with schema validator",
        "Deploy"
      ]
    },
    {
      "priority": 4,
      "severity": "medium",
      "issue": "Images Undersized (739 products)",
      "impact": "Poor presentation in AI agent results",
      "estimated_fix_time_hours": 6,
      "steps": [
        "Export undersized images list",
        "Reupload at 800x800+ minimum",
        "Bulk update in Shopify",
        "Verify"
      ]
    }
  ],

  "readiness_summary": {
    "chatgpt_ready": {
      "status": "not_ready",
      "blockers": [
        "GTIN missing on 876 variants",
        "UCP manifest not implemented",
        "Stripe integration not verified"
      ],
      "estimated_time_to_ready_days": 5
    },
    "gemini_ready": {
      "status": "not_ready",
      "blockers": [
        "UCP manifest not published",
        "API performance borderline (450ms avg)"
      ],
      "estimated_time_to_ready_days": 2
    },
    "perplexity_ready": {
      "status": "partial",
      "blockers": [
        "Attribute consistency incomplete",
        "Product descriptions vague"
      ],
      "estimated_time_to_ready_days": 3
    }
  }
}
```

---

## 4. Implementation Approach

### Data Collection Methods

```
1. Shopify API (Admin API v2024-01)
   - GET /products.json (paginated, 250 per page)
   - GET /products/{id}/variants.json
   - GET /products/{id}/metafields.json
   - Headers: X-Shopify-Access-Token

2. Website Scraping (Product Pages)
   - Fetch product pages (canonical URL from API)
   - Extract JSON-LD schema
   - Parse HTML for meta tags
   - Check image sizing

3. Protocol Validation
   - GET /.well-known/ucp (manifest check)
   - GET /.well-known/llms.txt (optional)
   - Test UCP endpoints if declared

4. Performance Testing
   - Time Shopify API queries (measure latency)
   - Test pagination speed
   - Simulate high-load scenarios
```

### Database Schema (for audit history)

```sql
CREATE TABLE audits (
  id UUID PRIMARY KEY,
  store_id TEXT NOT NULL,
  store_name TEXT,
  created_at TIMESTAMP DEFAULT NOW(),

  overall_score INTEGER,
  grade VARCHAR(2),

  -- Component scores
  gtin_score DECIMAL(3,1),
  attributes_score DECIMAL(3,1),
  inventory_score DECIMAL(3,1),
  schema_score DECIMAL(3,1),
  image_score DECIMAL(3,1),
  api_score DECIMAL(3,1),

  -- Counts
  total_products INTEGER,
  total_variants INTEGER,

  -- Results JSON (detailed findings)
  audit_results JSONB,

  -- Actionable recommendations
  action_plan JSONB,

  -- Readiness by platform
  chatgpt_ready BOOLEAN,
  gemini_ready BOOLEAN,
  perplexity_ready BOOLEAN,

  -- User context
  user_id UUID REFERENCES users(id),

  FOREIGN KEY (store_id) REFERENCES stores(id)
);

CREATE TABLE audit_trends (
  id UUID PRIMARY KEY,
  store_id TEXT NOT NULL,
  audit_id UUID REFERENCES audits(id),

  metric_name VARCHAR(100),
  metric_value DECIMAL(5,2),
  recorded_at TIMESTAMP,

  FOREIGN KEY (store_id) REFERENCES stores(id)
);
```

---

## 5. Priority Ranking Algorithm

### Issue Priority Score

```
priority_score = severity × impact × (1 - ease_of_fix)

where:
severity = 1-5 (critical to low)
impact = 1-5 (affects visibility across all platforms to single platform)
ease_of_fix = 0-1 (1 = very easy, 0 = very hard)

Example calculations:
1. GTIN Missing (876 variants)
   severity: 5 (blocks all AI platforms)
   impact: 5 (affects visibility everywhere)
   ease: 0.3 (need GS1 lookup, bulk import)
   score: 5 × 5 × 0.7 = 17.5 (Priority 1)

2. ProductGroup Schema
   severity: 4 (blocks AI understanding of variants)
   impact: 4 (affects checkout experience)
   ease: 0.7 (just theme edit)
   score: 4 × 4 × 0.3 = 4.8 (Priority 3)

3. Image Undersized
   severity: 2 (affects presentation only)
   impact: 3 (visual quality matters)
   ease: 0.8 (reupload + bulk update)
   score: 2 × 3 × 0.2 = 1.2 (Priority 4)
```

### Output Ranking

```
Rank issues by priority_score DESC, then by:
1. Estimated time to fix (easier first)
2. Potential revenue impact (higher first)
3. Frequency of merchant complaint (more common first)
```

---

## 6. Validation & Accuracy

### GTIN Validation Rules

```
Valid GTIN:
- Length: 12, 13, or 14 digits
- All characters: numeric (0-9 only)
- Check digit: Valid (if using UPC checksum)
- Not blank or "0000000000000"

Invalid examples:
- "ABC123DEF456" (contains letters)
- "12345" (too short)
- "123456789012345" (too long)
- "" (blank)
- null (missing)
```

### Schema Validation Rules

```
Valid Product Schema:
- @context: "https://schema.org"
- @type: "Product" or "ProductGroup"
- name: non-empty string
- description: non-empty string (optional but recommended)
- image: array of URLs (or single URL)
- offers: array with:
  - @type: "Offer"
  - price: numeric >0
  - priceCurrency: valid currency code (ISO 4217)
  - availability: one of:
    - "https://schema.org/InStock"
    - "https://schema.org/OutOfStock"
    - "https://schema.org/PreOrder"
    - "https://schema.org/Discontinued"

For ProductGroup (when variants exist):
- hasVariant: array of Product objects
- Or: aggregateOffer with offerCount
```

### Accuracy Testing

```
Validate against:
1. Google's Structured Data Testing Tool
2. Schema.org validators
3. Shopify API responses (ground truth)
4. Sample manual spot-checks (10% of results)

Target accuracy:
- GTIN detection: 99%+ (simple format check)
- Schema validation: 95%+ (may have edge cases)
- Inventory age: 99%+ (direct from API)
- API latency: 99%+ (direct measurement)
```

---

## 7. Performance Targets

### Scan Duration
- Small store (100 products): 30 seconds
- Medium store (1,000 products): 2 minutes
- Large store (10,000+ products): 5-10 minutes

### API Rate Limiting
- Shopify allows 2 requests/second
- Space requests to avoid throttling
- Implement exponential backoff for retries

### UI Responsiveness
- Report generation: <3 seconds
- Score calculation: <1 second
- Recommendation sorting: <500ms

---

## 8. Testing Checklist

- [ ] GTIN validation against 100 real products
- [ ] Schema extraction from 50 diverse themes
- [ ] Variant logic (single vs. multi-variant)
- [ ] API latency under different loads
- [ ] UCP manifest validation (with/without)
- [ ] Image sizing detection
- [ ] Inventory freshness calculation
- [ ] Report generation accuracy
- [ ] Mobile responsiveness
- [ ] Error handling (API failures, auth issues)
- [ ] Performance with 100k+ products

---

**End of Technical Requirements**
