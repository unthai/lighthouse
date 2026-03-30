# Project Lighthouse — Product Brief

## One-Liner

**Project Lighthouse tells Shopify merchants exactly why AI shopping agents can't sell their products — and fixes it in one click.**

---

## The Problem

A new wave of AI shopping agents is here. Google Shopping AI, ChatGPT plugins, Perplexity Shopping, Apple Intelligence, and dozens of startup agents now browse, evaluate, and buy products on behalf of consumers — without ever loading a product page.

These agents don't read pretty photos or clever copywriting. They read **structured data**: schema.org markup, product identifiers (GTIN/barcode), shipping details, return policies, and a new standard called **UCP (Universal Commerce Protocol)** — co-launched by Google and Shopify in early 2026.

**The harsh reality:**
- If an AI agent can't find a GTIN barcode, it **cannot match your product** across platforms
- If there's no return policy in structured data, the agent **refuses to complete the purchase**
- If there's no use-case context ("good for hiking in 10°C weather"), the agent **skips your product** in favor of competitors that provide it
- If there's no `/.well-known/ucp` manifest, the agent **treats your store as browse-only** — it literally cannot check out

Most Shopify merchants have no idea this is happening. Their products look great to humans but are invisible to AI.

---

## What Project Lighthouse Does

### 1. AI Readability Audit (Score 0–100)

Lighthouse scans any Shopify product and scores it across 6 categories:

| Category | Max Points | What It Checks |
|----------|-----------|----------------|
| Structured Data | 25 | ProductGroup schema, variant dimensions, brand, ratings |
| Product Identifiers | 15 | GTIN barcodes, SKU codes on every variant |
| AI Semantic Context | 30 | Use-case context, care instructions, fit guidance, temperature range |
| Shipping | 15 | Delivery details, delivery time, price expiration |
| Returns | 10 | Return policy, return method |
| UCP Infrastructure | 5 | `/.well-known/ucp` manifest, `/llms.txt` file |

The score is split: **70 points are deterministic** (rule-based, instant) and **30 points come from Gemini 2.5 Pro** analyzing the product's semantic quality and images.

### 2. SimGym — AI Shopper Simulations

Lighthouse runs 5 AI shopper personas against the product, each with a real shopping query:

- **Budget Traveler** — "Find comfortable travel clothing under budget for backpacking in Ireland"
- **Sustainable Shopper** — "Find ethically-made hoodie from organic materials with certifications"
- **Tech Enthusiast** — "Find performance hoodie with moisture management specs"
- **Gift Buyer** — "Gift hoodie — what size, easy returns?"
- **Accessibility-Focused** — "Soft on skin, easy to wash, no scratchy fabrics"

Each persona returns **BUY**, **ASK** (needs more info), or **SKIP** (won't recommend) — with a confidence score and a list of exactly what data is missing.

This shows merchants, in concrete terms: *"A gift buyer would ASK because you have no fit guidance and no return policy."*

### 3. One-Click Fixes

Every gap comes with a ready-to-run GraphQL mutation. Merchants can:
- **Copy** the mutation and run it in Shopify's GraphiQL console
- **Click "Apply Fix"** to execute it directly from the dashboard (with confirmation)

Fixing a gap and re-auditing immediately shows the score improvement with a before/after diff.

### 4. Batch Audit — Store-Wide Score

Merchants can audit their entire catalog in one run. Lighthouse processes up to 250 products, shows a store-wide average UCP score, and ranks products from worst to best — so they know exactly where to focus.

### 5. PDF Audit Report

A professional PDF report with cover page, score breakdown, gap list, GraphQL fixes, and SimGym results. Useful for:
- Sharing with team members who don't have Shopify admin access
- Presenting to clients (for agencies)
- Documentation for compliance tracking

### 6. Auto-Audit on Product Changes

Webhooks automatically trigger a re-audit when products are created or updated, keeping scores current without manual intervention.

---

## Who Is This For?

### Primary: Shopify Merchants (DTC Brands)
- **Pain:** Declining organic traffic as AI agents replace Google search for product discovery
- **Value:** Know exactly why AI agents skip their products, fix it, and get back into AI-driven shopping results
- **Segment:** Mid-market brands ($1M-$50M revenue) with 50-5,000 SKUs

### Secondary: Shopify Agencies & Consultants
- **Pain:** Clients ask "are we ready for AI commerce?" and there's no tool to answer
- **Value:** Run audits across client portfolios, generate branded PDF reports, upsell UCP optimization services
- **Segment:** Shopify Plus agencies managing 10-50 stores

### Tertiary: Enterprise / Marketplace Sellers
- **Pain:** Products listed on multiple platforms need consistent AI-readable data
- **Value:** GTIN/SKU gap detection, cross-platform data consistency
- **Segment:** Brands selling on Shopify + Amazon + Google Shopping

---

## Why It's Worth Paying For

### 1. Direct Revenue Impact

AI shopping agents are projected to influence **$1.2 trillion in e-commerce by 2027** (Gartner). If an AI agent skips your product, that's a lost sale you never even knew about. There's no "bounce" to measure — the customer never arrived.

A single missing return policy can block **every AI-driven purchase** of that product. Fixing it takes 30 seconds with Lighthouse.

### 2. Competitive Advantage Window

UCP launched in early 2026. Most merchants haven't heard of it yet. Early adopters who optimize their product data now will dominate AI shopping results before competitors catch up — the same way early SEO adopters dominated Google search.

### 3. No Existing Alternative

There is no other tool that:
- Scores Shopify products specifically for AI agent readability
- Simulates real AI shopping personas against your data
- Generates the exact GraphQL mutations to fix gaps
- Applies fixes directly from the dashboard

Merchants currently have to manually read the UCP spec, interpret it, figure out what's missing, write their own metafield updates, and hope they got it right. Lighthouse automates all of this.

### 4. Ongoing Value (Not One-Time)

Products change. New variants are added. Descriptions get updated. Seasonal products rotate in. Lighthouse continuously monitors and re-audits — the score is a living metric, not a one-time checkup.

### 5. Agency Multiplier

For agencies, Lighthouse is a revenue multiplier:
- **Audit service:** $200-500 per store audit (PDF report + recommendations)
- **Optimization service:** $1,000-5,000 per store to implement all fixes
- **Retainer:** Monthly monitoring + re-optimization as catalog changes

---

## Pricing Model (Research-Based)

Based on competitive analysis of UCP.tools ($9/mo), Instant (free), Plytix PIM ($325/mo), SEMrush ($99/mo), and consulting services ($5K-50K per project):

| Plan | Price | Includes |
|------|-------|----------|
| **Free** | $0/mo | 3 product audits/month, no SimGym, no PDF — acquisition funnel |
| **Starter** | $19/mo | 20 audits/month, live SimGym, PDF reports, audit diff |
| **Pro** | $49/mo | Unlimited audits, batch audit (500 products), Fix-It button, webhooks, full PDF |
| **Agency** | $149/mo | Everything in Pro + 10 stores, white-label PDF, API access, priority support |

**Pricing rationale:**
- **Free tier** matches Instant's free scanner — captures merchants who are just discovering the problem
- **Starter at $19** sits above UCP.tools ($9) but delivers 10x more — semantic scoring, personas, PDF
- **Pro at $49** competes with the $5K-50K consultants deliver as a one-time audit, but ongoing for $588/year
- **Agency at $149** is below SEMrush Pro ($99+) for SEO, but purpose-built for AI commerce

**ROI at Pro ($49/mo):** If fixing UCP gaps drives just 2 additional AI-agent sales/month at $50 AOV = $100 incremental revenue. 2x ROI from day one. A store with 500 products would pay $10K+ for a consulting audit — Lighthouse delivers the same plus ongoing monitoring for $588/year.

**See:** `docs/COMPETITIVE_LANDSCAPE.md` for full competitive research with sources.

---

## Key Differentiators

| Feature | Lighthouse | Instant (free) | UCP.tools ($9/mo) | Artybench | Consulting ($5K+) |
|---------|-----------|----------------|-------------------|-----------|-------------------|
| Per-product UCP scoring | 0-100, 6 categories | 0-100, basic | NO | NO | Manual |
| AI persona simulation | 5 personas, BUY/ASK/SKIP | NO | NO | NO | NO |
| One-click fixes | GraphQL from dashboard | NO | NO | NO | NO |
| Batch audit | Full catalog, store-wide score | NO | NO | NO | Top 50 only |
| Audit diff (before/after) | YES | NO | NO | NO | NO |
| Auto-monitoring | Webhooks | NO | $9/mo | YES | NO |
| PDF reports | Professional, multi-page | NO | NO | NO | Manual |
| Gemini multimodal | Images + text | NO | NO | NO | NO |
| Multi-agent coverage | All AI agents | ChatGPT only | UCP only | ChatGPT/Gemini/Perplexity | Varies |

---

## Technical Foundation

- Built on Shopify's official Remix App framework (not a theme hack)
- Uses Shopify Admin GraphQL API (read-only scopes — safe to install)
- Gemini 2.5 Pro for semantic analysis (Google's latest multimodal model)
- Works in mock mode for demos — no API keys needed to try it
- Security-hardened: input validation, SSRF protection, rate limiting, prompt injection guards

---

## The Bottom Line

**AI agents are the new search engine.** Just like merchants had to optimize for Google 15 years ago, they now need to optimize for AI shopping agents. Project Lighthouse is the tool that tells them exactly what's broken, exactly how to fix it, and does it for them in one click.

The merchants who act now will capture the AI commerce wave. The ones who don't will wonder why their traffic disappeared.
