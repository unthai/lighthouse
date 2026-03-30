# Lighthouse v2 — Product Plan
**Last updated:** 2026-03-29
**Status:** Planning

---

## Vision

> "Lighthouse audits your Shopify store for AI agent readiness — then fixes it."

Lighthouse is a **focused, sellable Shopify app** with one clear job:
tell merchants why ChatGPT, Gemini, and Perplexity can't see their products — and fix it automatically.

---

## What Exists Today (v1)

- ✅ AI Readability Auditor — product-level UCP/ACP scoring (0–100)
- ✅ 6-category scoring: Structured Data, Identifiers, Semantics, Shipping, Returns, UCP Infra
- ✅ SimGym — 5 AI shopper personas (BUY/ASK/SKIP via Gemini 2.5 Pro)
- ✅ Gap list with GraphQL mutation fixes
- ✅ PDF report download
- ✅ Mock mode (runs without API keys)
- ✅ Installed on KADO Japan (test store)

---

## v2 Additions — The "Fix" Loop

The audit finds gaps. v2 closes them automatically.

### Feature 1 — Auto-Fix: AI Meta Tags
**Closes gap:** "Missing SEO title / meta description" (common -5 to -10 pts)

- Appears as a **[Generate]** button next to SEO gaps in the audit report
- Uses Claude to generate:
  - Meta title (60 chars, includes brand + product type + key attribute)
  - Meta description (160 chars, benefit-led, includes call to action)
  - In EN/JA/FR based on store's active markets
- Writes back via `POST /products/{id}/metafields` (Shopify Admin API)
- Shows before/after diff for merchant approval before applying

**Effort:** 3 days

---

### Feature 2 — Bulk Catalog Audit
**Closes gap:** Currently audits one product at a time

- Scan entire catalog (or a collection) in one click
- Shows catalog-level score: "72% of your products are AI-ready"
- Sortable table: worst-scoring products first
- Bulk auto-fix: apply AI meta tags to all products below a score threshold

**Effort:** 4 days

---

### Feature 3 — Rescan + Score History
**Closes gap:** No way to track improvement over time

- Store audit results per product per date (already in Prisma schema)
- Show score trend: "You went from 54 → 78 in 14 days"
- Weekly digest email: "3 products dropped below 70 this week"

**Effort:** 2 days

---

### Feature 4 — UCP Infrastructure Generator
**Closes gap:** "No /.well-known/ucp manifest" (common -5 pts)

- One-click: generate the UCP manifest JSON
- Instructions to upload to Shopify Files
- llms.txt generator for AI agent discovery

**Effort:** 2 days

---

## Pricing (v2)

| Tier | Price | Features |
|------|-------|----------|
| Free | $0 | Audit 1 product, see full score + gaps |
| Starter | $9/mo | Unlimited single-product audits, rescan history |
| Pro | $19/mo | Bulk catalog audit, Auto-Fix (AI meta tags), UCP generator |
| Agency | $49/mo | Multi-store, white-label PDF, priority support |

**Conversion target:** Free → Paid = 10%

---

## Build Phases

### Phase 1 — Complete MVP (1 week)
Current v1 is functional but needs polish before App Store submission.

- [ ] Fix any install/auth issues (install-grant.png showed an error)
- [ ] Polish UI (Polaris components, consistent spacing)
- [ ] Add audit history page (already in routes)
- [ ] Test on 3 real stores
- [ ] Submit to Shopify App Store

### Phase 2 — Auto-Fix (1 week)
- [ ] Feature 1: AI Meta Tags (Claude API integration)
- [ ] Feature 4: UCP manifest generator
- [ ] Upgrade pricing page + Stripe billing

### Phase 3 — Bulk Audit (1 week)
- [ ] Feature 2: Bulk catalog scan
- [ ] Feature 3: Score history + trend view
- [ ] Weekly digest email

### Phase 4 — Scale (ongoing)
- [ ] SEO: blog posts ("Why ChatGPT can't sell your products")
- [ ] Agency white-label tier
- [ ] WooCommerce / BigCommerce expansion

---

## What Lighthouse Does NOT Do

To stay focused and sellable:

- ❌ Order tracking — that's a logistics tool
- ❌ B2B pricing — that's a sales tool
- ❌ Reviews — that's a social proof tool
- ❌ Translation — that's a localization tool

These go in a separate app (see PLAN_KADO_OPS.md).

---

## App Store Positioning

**Name:** Lighthouse — AI Readiness Audit
**Tagline:** "Is your store ready for ChatGPT Shopping?"
**Category:** Store Design → SEO
**Price shown:** Free to install

**Top 3 selling points:**
1. Know exactly why AI agents skip your products
2. Fix it in one click — AI generates the missing data
3. Track your score over time as you improve

---

## Success Metrics (6 months post-launch)

- 50,000 free audits
- 5,000 paid subscribers ($9–19/mo average)
- $45,000+ MRR
- 4.5+ stars on App Store
