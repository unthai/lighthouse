# Project Lighthouse — AI Readability Audit for Shopify

A Shopify Admin App that audits Product Detail Pages for AI agent readability, scored against the **UCP (Universal Commerce Protocol) 2026-01-11** standard.

## What It Does

- **Scores products 0–100** across 6 categories: Structured Data, Product Identifiers, AI Semantics, Shipping, Returns, UCP Infrastructure
- **Detects compliance gaps** with specific GraphQL mutation fixes
- **Runs 5 AI shopper personas** (SimGym) via Gemini 2.5 Pro to simulate BUY/ASK/SKIP decisions
- **Generates PDF audit reports** for download or sharing
- **Works without API keys** — full mock mode for demos

---

## Quick Start

### Prerequisites

- Node.js 20+
- A Shopify Partner account (for app setup)
- A Gemini API key (optional — runs in mock mode without one)

### 1. Install Dependencies

```bash
cd "SHOPIFY APP #1"
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Required for live Shopify integration
SHOPIFY_API_KEY=your_api_key_from_partner_dashboard
SHOPIFY_API_SECRET=your_api_secret

# Optional — enables Gemini AI analysis
# Without this, app runs in mock mode
GEMINI_API_KEY=your_gemini_api_key

# SQLite for local dev (default)
DATABASE_URL="file:./dev.db"

# Set to "true" to force mock mode even if API keys are set
MOCK_MODE=false
```

### 3. Set Up the Database

```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 4. Register the App with Shopify

```bash
npx shopify app dev
```

This will:
- Open a browser to connect your Shopify Partner account
- Create a development store if needed
- Start the local development server with tunneling (Cloudflare)
- Install the app on your dev store

### 5. Run Without Shopify (Demo Mode)

The app detects missing credentials and serves mock data automatically. Just run:

```bash
npm run dev
```

Then visit `http://localhost:3000` — it will work with the mock hoodie product.

---

## Usage

### Running an Audit

1. Open the app in your Shopify Admin
2. Enter a product ID (e.g., `gid://shopify/Product/8142396547234`) or click **Run Demo Audit**
3. Wait ~10-20 seconds for the Gemini analysis
4. Review the score breakdown, gap list, and GraphQL fixes
5. Click **Download PDF Report** to save the full audit

### Reading the Score

| Score | Status | AI Behavior |
|-------|--------|-------------|
| 70-100 | ✅ Good | Agents can transact confidently |
| 40-69 | ⚠️ Fair | Agents may ask follow-up questions |
| 0-39 | ❌ Poor | Agents will skip or refuse to transact |

### Applying Fixes

Each gap includes a ready-to-run GraphQL mutation. Copy it and run in:
**Shopify Admin → Apps → GraphiQL App**

---

## Project Structure

```
SHOPIFY APP #1/
├── app/
│   ├── components/
│   │   ├── ScoreCard.tsx        # Score overview with category breakdown
│   │   ├── GapTable.tsx         # Collapsible gap list grouped by category
│   │   ├── MutationBlock.tsx    # Copyable GraphQL mutation blocks
│   │   └── SimGymTable.tsx      # AI shopper persona results
│   ├── lib/
│   │   ├── types.ts             # Shared TypeScript interfaces
│   │   ├── shopify-graphql.server.ts  # Product fetching via Admin API
│   │   ├── ucp-checker.server.ts      # Checks /.well-known/ucp + /llms.txt
│   │   ├── ucp-scorer.server.ts       # Deterministic scoring (70 pts)
│   │   ├── gemini.server.ts           # Gemini semantic scoring (30 pts)
│   │   ├── simgym.server.ts           # 5 AI shopper personas
│   │   ├── pdf-generator.server.ts    # PDF report generation
│   │   └── mock-data.server.ts        # Mock product & audit data
│   ├── routes/
│   │   ├── app._index.tsx       # Home: product input + demo
│   │   ├── app.audit.$productId.tsx  # Audit results page
│   │   ├── app.history.tsx      # Audit history table
│   │   ├── api.audit.tsx        # POST: run audit, return JSON
│   │   └── api.report.$productId.tsx  # GET: download PDF
│   ├── db.server.ts             # Prisma client singleton
│   ├── shopify.server.ts        # Shopify app auth
│   └── root.tsx                 # HTML shell
├── docs/
│   ├── ucp_standard.md          # UCP rubric (used as Gemini context)
│   └── llms_txt_standard.md     # llms.txt format guide
├── prisma/
│   └── schema.prisma            # Session + AuditResult + SimGymResult
├── shopify.app.toml             # App scopes: read_products, read_metaobjects
└── .env.example
```

---

## Architecture

### Scoring Pipeline

```
Product ID
    ↓
fetchProductForAudit()         ← Shopify Admin GraphQL API
    ↓
checkUcpInfrastructure()       ← HEAD /.well-known/ucp + /llms.txt
    ↓
scoreProductDeterministically()  ← Rule-based: GTIN, SKU, vendor, etc. (70 pts)
    ↓ ↓ (parallel)
analyzeProductWithGemini()     ← Gemini 2.5 Pro multimodal (30 pts)
runSimGym()                    ← 5 personas × Gemini (BUY/ASK/SKIP)
    ↓
Merge + persist to SQLite
    ↓
Return AuditResult + SimGymResult
```

### Mock Mode

When `GEMINI_API_KEY` is unset or `MOCK_MODE=true`:
- Product data comes from `MOCK_PRODUCT` (deliberately incomplete hoodie)
- Audit score is `MOCK_AUDIT` (22/100 — demonstrates all gap types)
- SimGym results come from `MOCK_SIMGYM` (2 ASK, 2 SKIP, 1 ASK)
- PDF generation still works with mock data
- A yellow banner appears on all results indicating mock mode

---

## UCP Categories Scored

| Category | Max Points | What's Checked |
|----------|-----------|----------------|
| Structured Data | 25 | ProductGroup, variesBy, aggregateRating, brand |
| Product Identifiers | 15 | GTIN (barcode), SKU per variant |
| AI Semantics | 30 | useCaseContext, careInstructions, fitGuidance, temperatureRange |
| Shipping | 15 | OfferShippingDetails, deliveryTime, priceValidUntil |
| Returns | 10 | hasMerchantReturnPolicy, returnMethod |
| UCP Infrastructure | 5 | /.well-known/ucp manifest, /llms.txt |

---

## Required UCP Metafields

To get a high score, add these metafields to your products:

| Namespace | Key | Type | Description |
|-----------|-----|------|-------------|
| `ucp` | `use_case_context` | multi_line_text_field | When/where to wear it |
| `ucp` | `care_instructions` | multi_line_text_field | Washing, drying, care |
| `ucp` | `fit_guidance` | multi_line_text_field | Sizing, cut, fit notes |
| `ucp` | `temperature_range` | single_line_text_field | e.g., "5°C to 18°C" |
| `ucp` | `sustainability` | multi_line_text_field | Materials, certifications |

---

## Shopify API Scopes

The app requests these scopes (defined in `shopify.app.toml`):

- `read_products` — fetch product data, variants, media, SEO
- `read_metaobjects` — read UCP semantic metafields
- `read_content` — read pages (for llms.txt check)

---

## Deployment to Shopify

### Production Build

```bash
npm run build
```

### Deploy

```bash
npx shopify app deploy
```

This builds and submits the app to your Shopify Partner dashboard for review or direct install.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Remix (Shopify App template) |
| Admin UI | Shopify Polaris v13 |
| Auth | @shopify/shopify-app-remix v3 |
| Database | Prisma + SQLite (dev) / PostgreSQL (prod) |
| AI Scoring | Google Gemini 2.5 Pro |
| PDF | @react-pdf/renderer v4 |
| Runtime | Node.js 20+ |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `SHOPIFY_API_KEY` | For live use | Shopify Partner API key |
| `SHOPIFY_API_SECRET` | For live use | Shopify Partner API secret |
| `GEMINI_API_KEY` | Optional | Enables AI analysis + SimGym |
| `DATABASE_URL` | Yes | SQLite path or PostgreSQL URL |
| `MOCK_MODE` | No | Force mock mode (`true`/`false`) |

---

## License

MIT — Project Lighthouse by UNTH.AI
