# Project Lighthouse — Master Document
### AI Readability Audit for Shopify Products
**Prepared by:** UNTH.AI | **Date:** March 2026 | **Version:** 1.1

---

# SECTION 1: THE PROBLEM

## AI Agents Are the New Search Engine

In 2026, consumers no longer search for products — they ask AI to buy them.

Google Shopping AI, ChatGPT plugins, Perplexity Shopping, Apple Intelligence, and dozens of startup agents now browse, evaluate, and purchase products **autonomously** on behalf of consumers. They never load a product page. They never see your photos. They never read your clever copywriting.

They read **data**.

### The Numbers

| Metric | Value | Source |
|--------|-------|--------|
| AI-driven traffic to Shopify stores (2025) | **+700%** year-over-year | Shopify |
| AI orders to Shopify merchants (2025) | **+1,100%** year-over-year | Shopify |
| Consumers using AI shopping by late 2026 | **50%+** projected | Industry estimates |
| Online spend via AI agents by 2030 | **25%** of total | Morgan Stanley |
| Global agentic commerce opportunity by 2030 | **$1–5 trillion** | McKinsey |
| E-commerce transactions AI-executed by 2030 | **20%** | Gartner |
| Shopify stores invisible to AI agents today | **85–92%** | Ecommerce Fastlane |
| Conversion increase for early UCP adopters | **+28%** | Shopify |

### What Happens When AI Can't Read Your Product

An AI shopping agent receives this query: *"Find me a warm hoodie for a camping trip in Scotland in October, under $60, easy returns."*

The agent checks your product. Here's what it finds:

| What It Needs | What You Have | Result |
|--------------|---------------|--------|
| Temperature suitability | "Great for everyday wear" | **Can't confirm — SKIP** |
| Return policy in structured data | Policy buried in footer text | **Can't read it — BLOCK** |
| GTIN barcode | None on any variant | **Can't match cross-platform — SKIP** |
| Fit guidance | "Available in M, L, XL" | **Can't recommend size — ASK** |
| Care instructions | Nothing | **Can't answer "is it machine washable?" — ASK** |

**The agent skips your product. The customer never arrives. There's no "bounce" to measure. You lose a sale you never knew existed.**

### The New Standard: UCP (Universal Commerce Protocol)

On January 11, 2026, Google and Shopify co-launched the **Universal Commerce Protocol (UCP)** at the National Retail Federation conference. 20+ global partners endorsed it: Google, Shopify, Etsy, Wayfair, Target, Walmart.

UCP is to AI commerce what robots.txt was to web search — the standard that tells AI agents what your store sells, how to buy, and how to return.

**Without UCP compliance, AI agents treat your store as browse-only. They literally cannot check out.**

---

# SECTION 2: THE SOLUTION

## Project Lighthouse: Know Your AI Score. Fix It. Sell More.

Project Lighthouse is a Shopify app that scans your products, scores them for AI agent readability, shows exactly what's missing, and fixes it — in one click.

### How It Works (3 Steps)

```
Step 1: SCAN          Step 2: SCORE          Step 3: FIX
─────────────         ──────────────         ──────────────
Enter a product ID    Get a 0-100 score      Click "Apply Fix"
or audit your         across 6 categories    to patch gaps with
entire catalog        + AI persona results   pre-built mutations
```

### The 100-Point AI Readability Score

Every product is scored across 6 categories based on the UCP 2026-01-11 standard:

| Category | Max Points | What AI Agents Check |
|----------|-----------|---------------------|
| **Structured Data** | 25 | ProductGroup schema, variant dimensions, brand, ratings |
| **Product Identifiers** | 15 | GTIN barcodes, SKU codes on every variant |
| **AI Semantic Context** | 30 | Use-case context, care instructions, fit guidance, temperature range |
| **Shipping** | 15 | Delivery details, delivery time, price expiration |
| **Returns** | 10 | Return policy, return method |
| **UCP Infrastructure** | 5 | `/.well-known/ucp` manifest, `/llms.txt` file |

**70 points are deterministic** (instant, rule-based). **30 points come from Gemini 2.5 Pro** analyzing semantic quality and product images.

### Score Ranges

| Score | Label | What It Means |
|-------|-------|---------------|
| **70–100** | AI-Ready | Agents confidently recommend and transact |
| **40–69** | Needs Work | Agents ask follow-up questions — you may lose the sale |
| **0–39** | Not Discoverable | Agents skip your product entirely |

---

# SECTION 3: FEATURES

## Feature 1: SimGym — AI Shopper Simulations

Lighthouse doesn't just score your data. It simulates what happens when 5 different AI shopping agents encounter your product.

Each persona has a real shopping query, priorities, and dealbreakers:

### The 5 Personas

**1. Budget Traveler**
> "Find comfortable travel clothing under budget for a backpacking trip through Ireland in autumn"
- Needs: price, weight, durability, use-case context, shipping, return policy
- Dealbreakers: missing shipping info, no returns, no context

**2. Sustainable Shopper**
> "Find ethically-made hoodie from organic or recycled materials, GOTS or OEKO-TEX certified"
- Needs: material composition, certifications, origin country
- Dealbreakers: no materials, no certifications, no origin

**3. Tech Enthusiast**
> "Find performance hoodie with moisture management and temperature regulation specs"
- Needs: technical specs, measurable attributes, temperature range
- Dealbreakers: vague descriptions, no specs

**4. Gift Buyer**
> "I need a gift hoodie — is this suitable, what size, easy returns?"
- Needs: size guide, occasion context, return policy
- Dealbreakers: no fit guidance, no returns

**5. Accessibility-Focused**
> "Easy to put on, soft on skin, simple to wash — I can't tolerate scratchy fabrics"
- Needs: fabric texture, care instructions, fit guidance
- Dealbreakers: no care info, no material texture

### Each Persona Returns:

| Decision | Meaning |
|----------|---------|
| **BUY** | Product matches query, all critical info available |
| **ASK** | Product might match, but critical info is missing |
| **SKIP** | Product doesn't match or too much info is missing |

Plus: confidence score (0-100%), reasoning, and **exact list of missing fields**.

### Example Result (Mock Product: "Classic Pullover Hoodie")

| Persona | Decision | Confidence | Why |
|---------|----------|-----------|-----|
| Budget Traveler | ASK | 31% | Can't confirm weather suitability, no return policy |
| Sustainable Shopper | SKIP | 8% | Only "Cotton blend" — no certs, no origin |
| Tech Enthusiast | SKIP | 5% | Generic description, no specs |
| Gift Buyer | ASK | 22% | No fit guidance, no returns |
| Accessibility-Focused | ASK | 19% | "Cotton blend" insufficient for sensory needs |

**Overall Discoverability: 17/100** — This product is invisible to AI agents.

---

## Feature 2: One-Click Fixes

Every gap comes with a pre-built GraphQL mutation. No coding required.

**Option A: Copy & Paste**
Copy the mutation and run it in Shopify's GraphiQL console.

**Option B: Apply Fix (One Click)**
Click "Apply Fix" directly in the dashboard. Confirm the change. Done.

### Example Fix

**Gap:** No use-case context (ucp:useCaseContext) — CRITICAL, -10 points

**Fix applied in one click:**
```graphql
mutation AddUseCaseContext {
  productUpdate(input: {
    id: "gid://shopify/Product/8142396547234",
    metafields: [{
      namespace: "ucp",
      key: "use_case_context",
      value: "Suitable for casual everyday wear, outdoor events,
             and lounging. Best for 5°C–18°C.",
      type: "multi_line_text_field"
    }]
  }) {
    product { id }
    userErrors { field message }
  }
}
```

**Result:** +10 points instantly. Re-audit shows the improvement.

---

## Feature 3: Batch Audit — Store-Wide Score

Audit your entire catalog in one run.

- Click "Audit All Products" — processes up to 250 products
- See a **store-wide average UCP score**
- Products ranked from worst to best
- Focus on the lowest-scoring products first for maximum impact

### Use Case: Agency Portfolio Review

An agency managing 15 Shopify stores can batch-audit each one, generate PDF reports for every client, and prioritize optimization work by score.

---

## Feature 4: Audit Diff — Track Your Progress

Re-audit a product after making fixes. Lighthouse shows:

- **Score change** (+12 points since last audit)
- **Resolved gaps** (3 gaps fixed, shown in green)
- **New gaps** (1 new gap detected, shown in red)
- **Previous score and date** for comparison

This turns UCP optimization into a measurable process with clear progress.

---

## Feature 5: PDF Audit Report

A professional, multi-page PDF report containing:

1. **Cover page** — product name, store, date, score circle
2. **Score breakdown** — category bars with percentages
3. **Gap list** — all compliance gaps sorted by severity
4. **GraphQL fixes** — copy-paste-ready mutations
5. **SimGym results** — all 5 persona decisions with reasoning

**Use cases:**
- Share with team members who don't have Shopify admin access
- Present to clients (agency reports)
- Attach to compliance documentation
- Include in investor/partner materials

---

## Feature 6: Auto-Audit on Product Changes

Webhooks automatically trigger when products are created or updated.

- No manual re-auditing needed
- Scores stay current as catalog evolves
- Loop prevention built in (won't re-audit changes made by Lighthouse itself)

---

# SECTION 4: WHO IS THIS FOR

## Primary: Shopify Merchants (DTC Brands)

**Profile:** Mid-market brands ($1M–$50M revenue) with 50–5,000 SKUs

**Pain:** "My organic traffic is declining and I don't know why. My products look great but nothing is happening."

**Reality:** AI agents are replacing Google search for product discovery. If your products aren't AI-readable, you're invisible to the fastest-growing commerce channel.

**Value:** Know exactly why AI agents skip your products. Fix it. Get back into AI-driven shopping results.

---

## Secondary: Shopify Agencies & Consultants

**Profile:** Shopify Plus agencies managing 10–50 stores

**Pain:** "Clients ask 'are we ready for AI commerce?' and we have no tool to answer."

**Value:**
- Run audits across client portfolios
- Generate branded PDF reports
- Upsell UCP optimization as a new service line
- Charge $200–500 per store audit, $1K–5K for full optimization

---

## Tertiary: Enterprise / Multi-Channel Sellers

**Profile:** Brands selling on Shopify + Amazon + Google Shopping

**Pain:** Products need consistent AI-readable data across all platforms.

**Value:** GTIN/SKU gap detection, cross-platform data consistency, UCP compliance.

---

# SECTION 5: COMPETITIVE LANDSCAPE

## No Direct Competitor Exists

Research across Google, Shopify App Store, Product Hunt, G2, Capterra, and industry publications found **zero tools** that combine all of Lighthouse's capabilities.

### The 3 Closest Adjacent Tools

| Tool | What It Does | Price | What It Can't Do |
|------|-------------|-------|-----------------|
| **Instant** | Free single-product ChatGPT readiness score | Free | ChatGPT only, no personas, no fixes, no batch, no PDF |
| **UCP.tools** | Validates `/.well-known/ucp` endpoint structure | $9/mo | Protocol only — doesn't check product data quality |
| **Artybench** | Monitors if AI agents recommend your store | Custom | Monitoring only — doesn't explain why or how to fix it |

### The Rest of the Market

| Category | Examples | Price Range | Gap |
|----------|---------|------------|-----|
| Enterprise PIM | Salsify, Akeneo, Syndigo | $25K–$40K+/year | No AI readiness, enterprise-only |
| SEO Tools | SEMrush, Schema App, WordLift | $99+/mo | SEO-focused, not agentic commerce |
| Schema Validators | Google Rich Results, Webrex | Free–custom | Basic schema, not UCP or AI readiness |
| Consulting | Invisible Tech, PwC, dotSource | $5K–$50K+/project | One-time, not scalable, no ongoing monitoring |
| Product Data Apps | Attributify, Datify | Custom | Data cleanup only, no scoring or AI testing |

### Feature Comparison

| Capability | Lighthouse | Instant | UCP.tools | Artybench | Consulting |
|-----------|-----------|---------|-----------|-----------|------------|
| Per-product UCP scoring (0-100) | **YES** | Partial | NO | NO | Manual |
| AI persona simulation (SimGym) | **YES** | NO | NO | NO | NO |
| One-click GraphQL fixes | **YES** | NO | NO | NO | NO |
| Batch catalog audit | **YES** | NO | NO | NO | Top 50 |
| Audit diff (before/after) | **YES** | NO | NO | NO | NO |
| Auto-audit webhooks | **YES** | NO | $9/mo | YES | NO |
| PDF audit reports | **YES** | NO | NO | NO | Manual |
| Gemini multimodal analysis | **YES** | NO | NO | NO | NO |
| Multi-agent coverage | **All agents** | ChatGPT | UCP | 3 agents | Varies |
| Shopify-native embedded app | **YES** | YES | NO | YES | NO |

---

# SECTION 6: PRICING

## Research-Based Pricing Model

Benchmarked against UCP.tools ($9/mo), Instant (free), Plytix PIM ($325/mo), SEMrush ($99/mo), and consulting services ($5K–$50K per project).

| Plan | Price | What's Included | Target |
|------|-------|----------------|--------|
| **Free** | $0/mo | 3 audits/month, basic score, no SimGym, no PDF | Discovery — "see what your score is" |
| **Starter** | $19/mo | 20 audits/month, SimGym, PDF reports, audit diff | Solo merchants testing the waters |
| **Pro** | $49/mo | Unlimited audits, batch audit (500 products), Fix-It button, webhooks | Active DTC brands optimizing their catalog |
| **Agency** | $149/mo | Pro + 10 stores, white-label PDF, API access, priority support | Agencies and consultants |

### Why This Pricing

| Question | Answer |
|----------|--------|
| Why not charge more? | SMB Shopify merchants have low app budgets ($20–100/mo). Price must be below "I'll just hire a freelancer" threshold. |
| Why not charge less? | At $19/mo, merchants take it seriously enough to use it. Free-only tools get installed and forgotten. |
| Why $49/mo for Pro? | A consulting audit costs $5K–50K one-time. Lighthouse delivers the same + ongoing monitoring for $588/year. |
| Why $149/mo for Agency? | Agencies charge clients $200–500 per audit. 1 client audit pays for the entire monthly subscription. |

### ROI Calculation

**For a Pro subscriber ($49/mo):**

| Scenario | Math | ROI |
|----------|------|-----|
| 2 extra AI sales/month at $50 AOV | $100 revenue vs $49 cost | **2x** |
| 5 extra AI sales/month at $50 AOV | $250 revenue vs $49 cost | **5x** |
| 500-product store vs consulting | $588/year vs $10K+ one-time | **17x** |

**For an Agency subscriber ($149/mo):**

| Scenario | Math | ROI |
|----------|------|-----|
| 1 client audit billed at $300 | $300 revenue vs $149 cost | **2x** |
| 3 client audits/month at $300 | $900 revenue vs $149 cost | **6x** |
| Full optimization service at $3K | $3K revenue vs $149 cost | **20x** |

---

# SECTION 7: MARKET OPPORTUNITY

## Timing Is Everything

| Factor | Status |
|--------|--------|
| UCP launched | January 11, 2026 (2 months ago) |
| Merchant awareness | < 5% know about UCP or AI readiness |
| Market adoption | Early adopter phase — land grab in progress |
| Dominant tool | **None** — the category is open |
| Shopify merchants globally | 2+ million |

### TAM Calculation

| Funnel Stage | Number | Assumption |
|-------------|--------|------------|
| Shopify merchants worldwide | 2,000,000 | Shopify public data |
| Care about AI visibility (20%) | 400,000 | Growing rapidly as AI commerce grows |
| Would try a free audit tool (25%) | 100,000 | Conservative for a free tier |
| Convert to paid (10%) | 10,000 | Industry SaaS conversion rate |
| Average revenue per account | $50/mo | Mix of Starter, Pro, Agency |
| **Annual recurring revenue** | **$6M/year** | At 10K paid users |

**Aggressive scenario (2% of Shopify merchants paying $50/mo):** $24M ARR

---

# SECTION 8: TECHNOLOGY

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Remix (Shopify official app template) |
| Admin UI | Shopify Polaris v13 |
| Auth | @shopify/shopify-app-remix v3 |
| Database | Prisma + SQLite (dev) / PostgreSQL (prod) |
| AI Scoring | Google Gemini 2.5 Pro (multimodal) |
| PDF | @react-pdf/renderer v4 |
| Runtime | Node.js 20+ |

## Security (Hardened)

- Input validation on all user inputs (productId format, filename sanitization)
- SSRF protection (shop domain validation, image URL allowlist)
- Rate limiting (10 audits per shop per 15 minutes)
- Prompt injection guards (data wrapping, mutation output validation)
- Structured logging with secret redaction
- Security headers (X-Content-Type-Options, Referrer-Policy)
- Mock mode server-side only (no client-side bypass)
- Error correlation IDs (no internal detail leakage)

## Architecture

```
Product ID
    |
    v
[Shopify Admin GraphQL API] -----> Fetch product data
    |
    v
[UCP Infrastructure Check] -----> HEAD /.well-known/ucp + /llms.txt
    |
    v
[Deterministic Scorer] ----------> Rule-based: GTIN, SKU, vendor, etc. (70 pts)
    |           |
    v           v (parallel)
[Gemini 2.5 Pro] -----> Semantic analysis + image quality (30 pts)
[SimGym] --------------> 5 AI personas x Gemini (BUY/ASK/SKIP)
    |
    v
[Merge + Persist to DB]
    |
    v
[Dashboard / PDF / Batch / Webhooks]
```

---

# SECTION 9: ROADMAP

## v1.0 (Current) — Shipped

- Single product audit (0-100 score, 6 categories)
- SimGym (5 AI personas)
- PDF audit reports
- Mock mode for demos
- Audit history

## v1.1 (Current) — Shipped

- Batch audit (full catalog, store-wide score)
- Fix-It button (apply mutations from dashboard)
- Audit diff (before/after comparison)
- Webhooks (auto-audit on product changes)
- Security hardening (13 findings fixed)

## v1.2 (Next)

- Custom personas (merchants define their own shopper)
- Competitor benchmarking (compare against category averages)
- Image quality scoring (dedicated Gemini vision pass)
- Multi-language support
- Shopify Billing API integration (free/starter/pro/agency tiers)

## v2.0

- UCP manifest builder (generate and host `/.well-known/ucp`)
- Structured data injector (inject JSON-LD into storefront theme)
- Metafield autofill (Gemini generates UCP fields from description + images)
- Team dashboard (multi-store view for agencies)
- PostgreSQL migration (production-ready)

## v3.0

- Shopify Flow integration
- Bulk metafield writer (apply all fixes across hundreds of products)
- External API (n8n, Zapier integration)
- White-label PDF (agency branding)
- Historical trend charts (score evolution over time)

---

# SECTION 10: THE BOTTOM LINE

## For the Presentation

**Opening:** "85% of Shopify stores are invisible to AI shopping agents. Merchants are losing sales they don't even know about."

**Problem:** AI agents read data, not design. Most product pages are built for humans, not machines. The new UCP standard (Google + Shopify, Jan 2026) defines what AI agents need — and most stores fail it.

**Solution:** Project Lighthouse scores every product 0-100 for AI readability, simulates 5 AI shopper personas, and fixes gaps in one click.

**Traction:** No direct competitor. $0 → $6M ARR at 10K users. Category is wide open.

**Ask:** [Define based on context — launch on Shopify App Store, seek investment, recruit agency partners, etc.]

## For the Sales Page

**Headline:** "Your products look great to humans. But can AI agents sell them?"

**Subhead:** "85% of Shopify stores are invisible to ChatGPT, Google AI, and Perplexity. Lighthouse tells you why — and fixes it in one click."

**CTA:** "Check your score for free →"

**Social proof targets:** Early UCP adopters reporting +28% conversion. Shopify's own data showing +1,100% AI order growth.

---

# APPENDIX

## Key Sources

| Source | URL |
|--------|-----|
| Shopify Engineering: Building UCP | https://shopify.engineering/ucp |
| Google Developers: UCP Guide | https://developers.google.com/merchant/ucp |
| Shopify: Agentic Commerce at Scale | https://www.shopify.com/news/ai-commerce-at-scale |
| Shopify: Agentic-Ready Product Data | https://www.shopify.com/enterprise/blog/agentic-ready-product-data |
| Ecommerce Fastlane: 85% Stores Filtered | https://ecommercefastlane.com/shopify-ai-visibility-audit/ |
| McKinsey: Agentic Commerce Opportunity | https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-agentic-commerce-opportunity |
| Invisible Technologies: Agentic Commerce 2026 | https://invisibletech.ai/blog/agentic-commerce-2026 |
| UCP.tools | https://ucptools.dev/ |
| Instant: ChatGPT Readiness | https://instant.so/blog/chatgpt-shopify-readiness-report |
| Artybench | https://apps.shopify.com/artybench |

## File Reference

| Document | Path |
|----------|------|
| This document | `docs/LIGHTHOUSE_MASTER_DECK.md` |
| Product Brief | `docs/PRODUCT_BRIEF.md` |
| Competitive Landscape | `docs/COMPETITIVE_LANDSCAPE.md` |
| Security Decisions | `docs/SECURITY.md` |
| UCP Standard Reference | `docs/ucp_standard.md` |
| llms.txt Standard | `docs/llms_txt_standard.md` |
| README (technical) | `README.md` |
