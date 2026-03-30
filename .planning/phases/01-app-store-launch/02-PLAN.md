---
phase: 01-app-store-launch
plan: 02
type: execute
wave: 2
depends_on: ["01-01"]
files_modified: []
autonomous: false

must_haves:
  truths:
    - "App Store listing is submitted and awaiting review"
    - "Listing has a compelling headline, description, and 3 screenshots"
    - "App is categorized correctly (Store Design > SEO)"
    - "Pricing is set to Free to install"
  artifacts:
    - path: "screenshots/app-store-hero.png"
      provides: "Hero screenshot for listing"
    - path: "screenshots/app-store-score.png"
      provides: "Score breakdown screenshot"
    - path: "screenshots/app-store-gaps.png"
      provides: "Gap list screenshot"
  key_links:
    - from: "Shopify Partner Dashboard listing"
      to: "lighthouse.unth.ai"
      via: "App URL in listing"
      pattern: "application_url"
---

# Plan: App Store Listing + Submission

## Goal

Submit Lighthouse to the Shopify App Store with a complete listing — headline, description, screenshots, and pricing — so merchants can discover and install it.

## Must-Haves

- [ ] App Store listing submitted via Shopify Partner Dashboard
- [ ] Listing has title: "Lighthouse — AI Readiness Audit"
- [ ] Listing has tagline: "Is your store ready for ChatGPT Shopping?"
- [ ] 3 screenshots uploaded (existing screenshots/ dir has 3 PNG files)
- [ ] Pricing configured: Free to install (Starter + Pro tiers added in Phase 3)
- [ ] All required compliance fields filled (GDPR, privacy policy URL)

## Tasks

<task id="1" wave="1">
### Prepare App Store screenshots

**File:** `screenshots/` directory

**Action:** Rename + annotate existing screenshots for App Store use

**Details:**

The `screenshots/` directory already has 3 PNGs from 2026-03-16:
- `Screenshot 2026-03-16 at 3.24.30.png` — likely the score/audit result view
- `Screenshot 2026-03-16 at 3.24.38.png` — likely the gap table
- `Screenshot 2026-03-16 at 3.24.43.png` — likely the batch/history view

Shopify App Store requirements for screenshots:
- Dimensions: 1600 x 900px minimum (16:9)
- Format: PNG or JPEG
- Max file size: 5MB each
- Max 10 screenshots (we'll use 3)

Steps:
1. Open each screenshot to verify content
2. If screenshots are smaller than 1600x900, use macOS Preview → Tools → Adjust Size (do not stretch — add white padding if needed)
3. Rename to descriptive names:
   - `screenshots/app-store-hero.png` — the main score card view (most impactful)
   - `screenshots/app-store-gaps.png` — the gap list with fix mutations
   - `screenshots/app-store-batch.png` — the batch/history view

If existing screenshots are not suitable (wrong resolution, show dev mode banners), take new screenshots:
1. Install on KADO Japan dev store via production URL
2. Run an audit on a real product
3. Capture: (a) score card with category breakdown, (b) gap table expanded, (c) history page

Screenshot alt text to add in Partner Dashboard:
- Hero: "AI readiness score broken down by 6 UCP categories — instantly see where your products fall short"
- Gaps: "Detailed gap list with one-click GraphQL fixes — no guessing what to change"
- Batch: "Audit history tracking score improvements over time"
</task>

<task id="2" wave="1">
### Write App Store listing copy

**File:** (no file — entered directly in Partner Dashboard)

**Action:** Draft listing text and enter in Shopify Partner Dashboard

**Details:**

Navigate to: https://partners.shopify.com → Apps → Project Lighthouse → Distribution → App listing

Fill in all fields with this copy:

**App name:** Lighthouse — AI Readiness Audit

**Tagline (80 chars max):**
> Is your store ready for ChatGPT Shopping? Find out in 30 seconds.

**Short description (160 chars):**
> Audit any product for AI agent readiness. See your UCP score, fix compliance gaps, and track improvements over time — free to install.

**Long description (use Shopify's rich text editor):**

```
## Why AI agents skip your products

ChatGPT Shopping, Google AI Mode, and Perplexity all use AI agents to browse and recommend products. These agents don't read your pages like humans — they look for structured data: GTINs, use case context, return policy details, and UCP infrastructure.

If your products are missing this data, AI agents skip them. Lighthouse tells you exactly what's missing — and how to fix it.

## What Lighthouse does

**1. Score any product in 30 seconds**
Paste a product ID and get a 0–100 AI Readiness Score across 6 categories: Structured Data, Product Identifiers, AI Semantics, Shipping, Returns, and UCP Infrastructure.

**2. See exactly what's missing**
A detailed gap list shows every compliance issue with a ready-to-run GraphQL fix. Copy-paste into Shopify's GraphiQL app to apply.

**3. Simulate how AI agents see your store**
SimGym runs 5 AI shopper personas (Gift Seeker, Budget Shopper, Eco Shopper, Size-Anxious Buyer, Returns-Sensitive Shopper) via Gemini 2.5 Pro. Each one returns a BUY / ASK / SKIP decision with a reason. Know your conversion rate before your customers do.

**4. Track improvements over time**
Every audit is saved. Re-audit after making changes to see your score improve.

## Who it's for

- Shopify merchants selling on Google Shopping or planning to optimize for AI discovery
- SEO-conscious store owners who want their products found by next-generation search
- Agencies managing client stores who need an objective AI readiness baseline

## Free to install
Audit 1 product per day for free. Upgrade to Starter ($9/mo) for unlimited audits, or Pro ($19/mo) for bulk catalog scanning and auto-fix.
```

**App category:** Store Design > SEO

**Pricing:** Free to install

**Privacy policy URL:** https://lighthouse.unth.ai/privacy

**Support email:** mat@unthai.me

**Support site:** https://lighthouse.unth.ai
</task>

<task id="3" wave="1" type="checkpoint:human-verify">
### Submit app for Shopify App Store review

**File:** (Shopify Partner Dashboard — no code files)

**Action:** Human action required — submit via Partner Dashboard UI

**Details:**

This task cannot be automated — submission requires clicking through the Shopify Partner Dashboard UI.

**Before submitting, verify this checklist:**
- [ ] App installs without errors on a fresh dev store (test store separate from KADO Japan)
- [ ] All 5 compliance webhooks respond correctly:
  - POST /webhooks (products/create, products/update)
  - POST /webhooks/customers/data_request
  - POST /webhooks/customers/redact
  - POST /webhooks/shop/redact
- [ ] Privacy policy page loads at https://lighthouse.unth.ai/privacy (route: `privacy.tsx` already exists)
- [ ] App loads in Shopify Admin embedded iframe without Content Security Policy errors
- [ ] Mock mode banner does NOT appear in production (MOCK_MODE=false in production .env)

**Submission steps:**
1. https://partners.shopify.com → Apps → Project Lighthouse → Distribution
2. Click "Create listing"
3. Paste all copy from Task 2
4. Upload 3 screenshots from Task 1
5. Set pricing: Free plan visible, Starter/Pro coming soon (can add after billing is built in Phase 3)
6. Click "Submit for review"

**Shopify review timeline:** Typically 5-10 business days for first submission.

**While awaiting review:**
- Continue with Phase 2 (Auto-Fix + UCP Generator)
- Shopify may request changes — most common: missing GDPR webhook responses, broken install flow

**Resume signal:** Type "submitted" when review request is sent, or describe any blocker.
</task>

## Verification

- [ ] Partner Dashboard shows listing status "In review" or "Pending review"
- [ ] https://lighthouse.unth.ai/privacy returns HTTP 200 with a privacy policy page
- [ ] App installs on a fresh Shopify dev store via the install URL from DEPLOYMENT.md
- [ ] All 5 webhook endpoints return HTTP 200 when called (can test via Partner Dashboard webhook simulator)
