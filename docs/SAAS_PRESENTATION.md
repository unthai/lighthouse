# [PLATFORM] — The AI Toolkit for E-Commerce

---

## 1. THE STORY

A merchant in Tokyo sells 43,000 products online. Her photos are beautiful. Her descriptions are polished. Her store looks perfect to humans.

But when a customer asks ChatGPT *"Find me a Pokemon deck case under $30 with fast shipping"* — her products don't appear. Not in ChatGPT. Not in Google AI. Not in Perplexity.

She runs [PLATFORM]. Score: **17 out of 100.**

No barcodes. No return policy in structured data. No shipping details machines can read. No UCP manifest. Her store is invisible to every AI shopping agent on the planet.

She clicks "Fix All." Ten minutes later, her score is **47**. Two days later, after filling in the remaining gaps: **78**. Her products start appearing in AI recommendations.

**This is the problem [PLATFORM] solves — for every store, on every platform, worldwide.**

---

## 2. WHY NOW

Three things happened in 2026 that created this opportunity:

**AI agents started buying products.**
ChatGPT Shopping, Google AI Overviews, Perplexity Buy, Apple Intelligence — consumers no longer search for products. They ask AI to buy them. AI-driven traffic to e-commerce grew **+700% in 2025**. AI-driven orders grew **+1,100%**.

**New protocols defined what AI agents need.**
Google and Shopify launched UCP (Universal Commerce Protocol). OpenAI and Stripe launched ACP (Agentic Commerce Protocol). For the first time, there are standards for what product data AI agents require.

**Almost no one is ready.**
**85-92% of online stores** are invisible to AI agents today. **60% of product catalogs** have critical data gaps. Merchants don't know this is happening — there's no bounce rate for a customer who never arrived.

The window is open. The merchants who act now capture the AI commerce wave. The rest disappear.

---

## 3. THE PROBLEM

### For merchants
E-commerce is overwhelming. Merchants juggle 10+ tools daily — SEO checkers, image optimizers, inventory managers, pricing tools, review platforms, analytics dashboards. Each tool is siloed, expensive, and platform-specific.

Now add AI readiness to the list. Two new protocols to comply with. Structured data to fix. Metafields to fill. Manifests to publish. No merchant has time for this.

### For AI agents
AI shopping agents need structured, machine-readable product data to serve customers. But most product pages are built for human eyes — beautiful photos, clever copywriting, and zero structured data. An AI agent looking at a typical product page sees:

| What AI Needs | What Most Stores Have |
|--------------|----------------------|
| GTIN barcode for cross-platform matching | Nothing |
| Return policy in structured data | Policy buried in a footer page |
| Shipping cost and delivery time | "Contact us for shipping info" |
| Use-case context ("good for 5-18°C") | "Great for everyday wear" |
| Machine-readable variant attributes | "Available in S, M, L" |

**Result:** The agent skips the product. The sale never happens. The merchant never knows.

### No single solution exists
| Tool | What It Covers | What It Misses |
|------|---------------|----------------|
| Instant | ChatGPT readiness (1 product) | No fixes, no batch, no other agents |
| UCP.tools | Protocol validation | No product data quality |
| Artybench | AI visibility monitoring | No optimization or fixes |
| SEMrush | SEO | No AI commerce readiness |
| Salsify/Akeneo | Product data (enterprise) | $25K+/year, no AI focus |
| Consultants | Custom audits | $5-50K, one-time, slow |

**No platform combines: multi-tool + multi-platform + AI-powered + self-service + affordable.**

---

## 4. THE SOLUTION

[PLATFORM] is a **modular AI toolkit for e-commerce**. Each tool solves one specific problem. Together, they cover the full management lifecycle.

### How it works

```
1. CONNECT           2. AUDIT              3. FIX
Connect your store   AI analyzes every     One-click fixes
(any platform)       product and scores    applied instantly
                     your readiness
```

### Launch Tools (Built and Running)

| Tool | What It Does | Impact |
|------|-------------|--------|
| **AI Readiness Score** | Scores products 0-100 against UCP + ACP (dual protocol) | Know exactly where you stand |
| **Product Data Auditor** | GTIN validation, attribute completeness, gap detection | Find every missing field |
| **AI Content Generator** | Auto-writes descriptions, metafields via Gemini AI | Fill gaps in seconds, not hours |
| **Purchase Scenarios** | Simulates 4 AI agent tasks: Discovery, Recommendation, Transaction, Post-Purchase | See if AI agents can actually buy your product |
| **One-Click Fix** | Applies GraphQL mutations directly from the dashboard | No coding, no copy-paste |
| **Batch Operations** | Audit and fix entire catalogs at once | Scale from 1 product to 10,000 |
| **PDF Reports** | Professional audit reports for teams and clients | Share results without giving admin access |

### Wave 2 (Next)

| Tool | What It Does |
|------|-------------|
| **SEO Analyzer** | Title, meta, schema.org audit per product |
| **Image Optimizer** | Alt text generator, quality scoring, accessibility |
| **Return Policy Generator** | AI-written, jurisdiction-aware policies |
| **llms.txt Builder** | Generate AI-readable store profiles |
| **UCP Manifest Builder** | Generate and host `/.well-known/ucp` |

### Wave 3 (Future)

| Tool | What It Does |
|------|-------------|
| **Multi-Channel Sync** | Push products to Shopify + WooCommerce + Amazon |
| **Pricing Intelligence** | Competitor monitoring, dynamic pricing |
| **Inventory Monitor** | Stock alerts, sync freshness |
| **Store Health Dashboard** | One unified score across all tools |
| **Competitor Tracker** | Monitor competitor catalogs and pricing |

---

## 5. BUILT FOR AGENTS, NOT JUST HUMANS

This is what separates [PLATFORM] from every other e-commerce tool.

Most SaaS builds dashboards for humans to click. We build **tools that AI agents can use directly.** The merchant doesn't need to open a dashboard. Their AI agent does it for them.

### Three Layers

| Layer | Who Uses It | How |
|-------|------------|-----|
| **Dashboard** | Merchants who want to see and click | Web UI with Polaris components |
| **REST API** | Agencies, automations, n8n/Zapier | `POST /api/v1/audit`, `POST /api/v1/fix` |
| **MCP Server** | Any AI agent (Claude, GPT, custom) | Native tool calls — no API key management |

### What this looks like in practice

```
An AI agent receives: "Optimize my store for AI shopping"

    → Calls [PLATFORM]: audit_store("kado-japan.myshopify.com")
    → Receives: 250 products scored, average 23/100, 847 gaps found
    → Calls [PLATFORM]: batch_fix(top_50_products)
    → 50 products fixed, average score jumps to 61/100
    → Reports: "Fixed 50 products. AI visibility improved 165%."

The merchant wakes up to a healthier store.
```

### MCP Server Tools

```json
{
  "tools": [
    "audit_store",
    "audit_product",
    "fix_product",
    "batch_audit",
    "batch_fix",
    "get_health",
    "generate_content",
    "generate_manifest"
  ]
}
```

**Every AI agent in the world becomes a potential customer.** Not just the merchants — the agents themselves.

---

## 6. PLATFORM ARCHITECTURE

```
┌─────────────────────────────────────────────────────┐
│              [PLATFORM] CORE                         │
│                                                     │
│  Scoring Engine │ AI Models │ Reports │ Billing     │
│  Usage Tracking │ Caching  │ API Gateway            │
└─────────┬──────────────┬──────────────┬─────────────┘
          │              │              │
  ┌───────▼──────┐ ┌────▼─────┐ ┌──────▼──────┐
  │ TOOL MODULES │ │CONNECTORS│ │ AI ENGINE   │
  │              │ │          │ │             │
  │ Readiness    │ │ Shopify  │ │ Gemini Flash│
  │ SEO          │ │ WooCom   │ │ Gemini Pro  │
  │ Images       │ │ PrestaS  │ │ Claude      │
  │ Pricing      │ │ Magento  │ │ OpenAI      │
  │ Inventory    │ │ BigCom   │ │ (BYOK)      │
  │ [extensible] │ │ [any]    │ │ [any]       │
  └──────────────┘ └──────────┘ └─────────────┘
```

Each layer is **independent and extensible:**
- Add a new tool without touching connectors
- Add a new platform without touching tools
- Swap AI models without touching anything else

---

## 7. MARKET OPPORTUNITY

| Metric | Value | Source |
|--------|-------|--------|
| Global e-commerce stores | **7.5M+** | Industry data |
| AI commerce traffic growth | **+700% YoY** | Salesforce 2024 |
| AI commerce order growth | **+1,100% YoY** | Shopify peak data |
| AI commerce TAM by 2030 | **$1-5 trillion** | McKinsey |
| Stores invisible to AI | **85-92%** | Ecommerce Fastlane |
| Catalogs with data gaps | **60%+** | Industry benchmarks |
| Early UCP adopter conversion lift | **+28%** | Shopify |

### Revenue projection (conservative)

| Year | Paid Users | ARPU | ARR |
|------|-----------|------|-----|
| Y1 | 500 | $40/mo | $240K |
| Y2 | 3,000 | $50/mo | $1.8M |
| Y3 | 15,000 | $60/mo | $10.8M |

Plus API/MCP revenue from agent integrations (not modeled — upside).

---

## 8. THREE PRODUCT TIERS

The platform evolves with the merchant. Each tier serves a different level of maturity.

### SaaS 1.0 — Tools ("Do it yourself")

| Plan | Price | For | Key Feature |
|------|-------|-----|-------------|
| **Free** | $0/mo | Starter | 3 audits, see your score |
| **Lite** | $9/mo | Starter+ | 20 audits, GTIN checker, basic PDF |
| **Standard** | $29/mo | Growth | 100 audits, all tools, full PDF, SEO |
| **Pro Tools** | $49/mo | Scaler | Unlimited, batch, export, webhooks |

### SaaS 2.0 — AI Assistant ("Do it with AI")

| Plan | Price | For | Key Feature |
|------|-------|-----|-------------|
| **AI Assist** | $79/mo | Growth | AI generates content, you click approve |
| **AI Pro** | $149/mo | Scaler | Batch AI generation, content calendar, ad copy |
| **AI Agency** | $299/mo | Agency | 10 stores, white-label, API, client reports |

### SaaS 3.0 — AI Employee ("AI does it for you")

| Plan | Price | For | Key Feature |
|------|-------|-----|-------------|
| **1 AI Employee** | $199/mo | Scaler | Choose: Commerce OR Content OR Marketing manager |
| **AI Team** | $399/mo | Business | 3 AI employees working together |
| **Full Team** | $799/mo | Enterprise | All employees + custom workflows + API + MCP |

### AI Employees Available

| Employee | What It Does Autonomously |
|----------|--------------------------|
| **Commerce Manager** | Audits products, fixes data, monitors UCP/ACP, weekly health reports |
| **Content Creator** | Writes descriptions, blog posts, emails, ad copy, social posts |
| **Marketing Manager** | Plans social calendar, suggests audiences, monitors competitors, plans campaigns |
| **Customer Service** *(future)* | Answers product questions, handles returns, manages reviews |
| **Analytics Manager** *(future)* | Performance reports, forecasting, trend detection |

### The Upgrade Path

```
Free → "My score is 17?!" → Lite ($9)
   → Fixes some gaps manually, too slow → Standard ($29)
      → Needs AI to write content → AI Assist ($79)
         → Wants automation → AI Employee ($199)
            → Needs content + marketing too → AI Team ($399)
```

### ROI at Every Level

| Need | Human Cost | [PLATFORM] Cost | Savings |
|------|-----------|----------------|---------|
| Product data management | $2,000-3,000/mo | $49/mo | 97% |
| Content writing | $2,000-4,000/mo | $79/mo | 97% |
| Store manager | $3,000-5,000/mo | $199/mo | 95% |
| Full team (3 people) | $7,000-12,000/mo | $399/mo | 95% |

**The pitch: "Why pay a human $5,000/month when your AI employee does it for $199/month?"**

### API & Agent Pricing

| Tier | Price | For |
|------|-------|-----|
| API Free | $0/mo | Testing (50 calls) |
| API Starter | $29/mo | Small integrations (1,000 calls) |
| API Pro | $99/mo | Production agents (10,000 calls) |
| MCP Access | Included in API Pro+ | Claude, GPT, custom agents |

---

## 9. BUSINESS MODEL

**Revenue:** SaaS subscriptions (Stripe) + API usage fees + AI Employee plans.

**Cost structure:**
- AI: Gemini Flash free tier (1,500 req/day). BYOK for heavy users — they pay their own AI costs.
- Hosting: Docker on VPS (~$50/mo). Scales with demand.
- Estimated **97% gross margin** on tool subscriptions, **85% on AI Employee** plans (higher AI usage).

**Moats:**
- **Platform connectors** — once connected, switching costs are high
- **Data network effects** — more users = better benchmarks and scoring
- **Tool ecosystem** — each new tool increases retention and value
- **Agent integration** — being the MCP tool every agent calls = platform lock-in
- **Direct billing** — own the customer relationship (not through app stores)

---

## 10. TECHNOLOGY

| Layer | Stack |
|-------|-------|
| **Core** | TypeScript, Remix, PostgreSQL, Prisma |
| **AI** | Gemini Flash (batch), Gemini Pro (single), BYOK (Claude, OpenAI) |
| **Connectors** | Shopify GraphQL, WooCommerce REST, PrestaShop WebService |
| **Infrastructure** | Docker, Traefik (TLS), VPS (scalable to cloud) |
| **Billing** | Stripe Subscriptions |
| **Security** | Input validation, SSRF protection, rate limiting, prompt injection guards, API key encryption |

---

## 11. ROADMAP

| When | What |
|------|------|
| **Q1 2026** | Shopify app live. Core tools built and deployed. Production on VPS. |
| **Q2 2026** | SaaS launch. Stripe billing. WooCommerce connector. REST API v1. |
| **Q3 2026** | Wave 2 tools. PrestaShop connector. MCP server. |
| **Q4 2026** | Wave 3 tools. Agency features. Agent marketplace. |
| **2027** | Enterprise API. International expansion. Tool marketplace (third-party tools). |

---

## 12. TRACTION

**Not a slide deck — a working product.**

| What | Status |
|------|--------|
| App built and deployed to production | **Done** |
| Running on real store (Kado Japan, 300+ products) | **Done** |
| Score improvement after fixes | **17 → 47** (+176%) |
| Security audit: 13 findings identified and fixed | **Done** |
| Batch audit: 250 products in one run | **Working** |
| One-click fix: apply mutations from dashboard | **Working** |
| AI content generation: Gemini writes metafields | **Working** |
| Dual protocol scoring: UCP + ACP | **Working** |
| PDF reports: professional, downloadable | **Working** |
| GTIN health check with validation | **Working** |
| 4 AI agent purchase scenarios | **Working** |
| Privacy policy and GDPR compliance | **Done** |
| Production deployment with PostgreSQL + TLS | **Done** |

---

## 13. THE TEAM

**UNTH.AI** — AI-powered tools for commerce.

- Founded by Mathieu Buglet
- Based in Thailand
- Building at the intersection of AI, e-commerce, and agent systems
- Portfolio: 20+ projects across commerce, automation, and AI agents (Kado Japan, OpenClaw, UNTH Dashboard)
- Technical: Full-stack TypeScript, Shopify ecosystem, Gemini/Claude AI, MCP protocol

---

## 14. THE ASK

### What we're looking for

**Early adopters**
- 10-20 Shopify/WooCommerce merchants willing to test and give feedback
- Agencies managing multiple stores who want to try batch auditing

**Partners**
- E-commerce platforms interested in native integration
- AI agent developers who want MCP tool access

**Investment (optional)**
- $150K seed to accelerate Wave 2/3 development and hire a frontend designer
- Use of funds: 60% engineering, 25% go-to-market, 15% operations

### What you get
- **First-mover position** in AI commerce tooling — a category with no dominant player
- **Working product** — not a pitch, not a prototype, a deployed app with real results
- **Massive timing** — AI commerce growing 700%+ with 85% of stores unprepared
- **Platform play** — not a feature, not an app, a platform that agents and humans both use

---

*[PLATFORM] — AI tools to simplify e-commerce.*

*Every store. Every platform. Every AI agent.*
