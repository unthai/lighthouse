---
phase: 02-auto-fix-ucp
plan: 02
type: execute
wave: 2
depends_on: ["01-01"]
files_modified:
  - app/routes/app.ucp-generator.tsx
  - app/lib/ucp-manifest.server.ts
  - app/routes/app.tsx
  - app/routes/app.history.tsx
autonomous: true

must_haves:
  truths:
    - "Merchant can navigate to /app/ucp-generator and see a generated UCP manifest JSON for their store"
    - "Merchant can download the manifest as a JSON file"
    - "Merchant sees instructions for hosting the file at /.well-known/ucp on their Shopify store"
    - "Merchant can generate an llms.txt file and see copy-paste instructions"
    - "app.history.tsx shows a score trend sparkline for products that have been audited multiple times"
  artifacts:
    - path: "app/routes/app.ucp-generator.tsx"
      provides: "UCP manifest + llms.txt generator UI"
      exports: ["loader", "default"]
    - path: "app/lib/ucp-manifest.server.ts"
      provides: "generateUcpManifest() and generateLlmsTxt()"
      exports: ["generateUcpManifest", "generateLlmsTxt"]
  key_links:
    - from: "app/routes/app.ucp-generator.tsx"
      to: "app/lib/ucp-manifest.server.ts"
      via: "loader calling generateUcpManifest"
      pattern: "generateUcpManifest"
    - from: "app/routes/app.history.tsx"
      to: "AuditResult table"
      via: "Prisma groupBy productId"
      pattern: "prisma.auditResult.findMany"
---

# Plan: UCP Manifest Generator + Score Trend Chart

## Goal

Merchants can generate their store's UCP manifest and llms.txt in one click, plus see their score trend over time in the history view.

## Must-Haves

- [ ] `app.ucp-generator.tsx` route loads store data and renders a complete UCP manifest JSON
- [ ] "Download JSON" button creates a file download of the manifest
- [ ] llms.txt tab shows generated content and upload instructions
- [ ] History page shows a sparkline chart for products audited 2+ times
- [ ] Navigation item "UCP Generator" added to app sidebar (app.tsx)

## Tasks

<task id="1" wave="1">
### Create ucp-manifest.server.ts — manifest and llms.txt generators

**File:** `app/lib/ucp-manifest.server.ts`

**Action:** Create

**Details:**

Create two pure functions that generate the file content:

**`generateUcpManifest(shopData)`**

Accepts:
```typescript
interface ShopData {
  shopDomain: string;      // e.g. "rgm0e1-u1.myshopify.com"
  shopName: string;        // e.g. "KADO Japan"
  primaryDomain: string;   // e.g. "kadojapan.com" (custom domain if set)
  email: string;
  currency: string;        // e.g. "USD"
  countriesServed: string[]; // e.g. ["JP", "US", "FR"]
}
```

Returns a JSON object matching the UCP manifest format (see `docs/ucp_standard.md`):
```json
{
  "ucpVersion": "2026-01-11",
  "platform": "shopify",
  "store": {
    "name": "KADO Japan",
    "domain": "kadojapan.com",
    "contact": "contact@kadojapan.com",
    "currency": "USD",
    "markets": ["JP", "US", "FR"]
  },
  "capabilities": {
    "structured_data": true,
    "product_identifiers": true,
    "semantic_metafields": false,
    "shipping_details": false,
    "return_policy": false
  },
  "generatedAt": "2026-03-29T00:00:00Z",
  "generator": "Lighthouse by UNTH.AI"
}
```

The `capabilities` fields should default to `false` — merchants must manually verify them. Add a comment explaining this.

**`generateLlmsTxt(shopData)`**

Returns a string in llms.txt format (see `docs/llms_txt_standard.md`):
```
# KADO Japan

> Japanese lifestyle products for the modern home

## Store
- Platform: Shopify
- Domain: kadojapan.com
- Currency: USD
- Markets: Japan, United States, France

## Product Catalog
- Browse all products: https://kadojapan.com/collections/all
- Search: https://kadojapan.com/search

## Customer Service
- Contact: contact@kadojapan.com
- Returns: https://kadojapan.com/policies/refund-policy
- Shipping: https://kadojapan.com/policies/shipping-policy

## AI Agent Notes
- This store uses UCP-compliant product metafields
- Product GTINs available via Shopify API
- UCP manifest: https://kadojapan.com/.well-known/ucp
```

Export both functions. No external API calls — pure data transformation.
</task>

<task id="2" wave="1">
### Create app.ucp-generator.tsx route

**File:** `app/routes/app.ucp-generator.tsx`

**Action:** Create

**Details:**

**Loader:**
```typescript
export async function loader({ request }: LoaderFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  // Fetch shop data via Admin API GraphQL
  const shopQuery = await admin.graphql(`
    query ShopData {
      shop {
        name
        email
        primaryDomain { host }
        currencyCode
        shipsToCountries
      }
    }
  `);
  const { shop } = await shopQuery.json();

  const shopData = {
    shopDomain: session.shop,
    shopName: shop.name,
    primaryDomain: shop.primaryDomain.host,
    email: shop.email,
    currency: shop.currencyCode,
    countriesServed: shop.shipsToCountries ?? [],
  };

  const ucpManifest = generateUcpManifest(shopData);
  const llmsTxt = generateLlmsTxt(shopData);

  return json({ ucpManifest, llmsTxt, shopData });
}
```

**UI (two tabs — "UCP Manifest" and "llms.txt"):**

Use Polaris `Tabs` component. Tab 0: UCP Manifest. Tab 1: llms.txt.

**Tab 0 — UCP Manifest:**
```
┌──────────────────────────────────────────────────────────┐
│ UCP Manifest Generator                                    │
│                                                          │
│ Your /.well-known/ucp manifest tells AI agents what      │
│ your store supports. Download it and upload it to        │
│ Shopify Files.                                           │
│                                                          │
│ ┌──────────────────────────────────────────────────────┐│
│ │ {                                                    ││  ← read-only code block
│ │   "ucpVersion": "2026-01-11",                       ││
│ │   ...                                               ││
│ │ }                                                   ││
│ └──────────────────────────────────────────────────────┘│
│                                                          │
│ [Download ucp.json]     [Copy JSON]                     │
│                                                          │
│ ─── How to host this file ──────────────────────────── │
│                                                          │
│ 1. Go to Shopify Admin → Content → Files                │
│ 2. Upload ucp.json                                       │
│ 3. Copy the CDN URL Shopify gives you                    │
│ 4. Create a URL redirect:                                │
│    Admin → Online Store → Navigation → URL redirects    │
│    From: /.well-known/ucp                                │
│    To: [CDN URL from step 3]                             │
│ 5. Re-run Lighthouse audit — UCP Infrastructure +5 pts! │
└──────────────────────────────────────────────────────────┘
```

Use Polaris `Box` with `background="bg-surface-secondary"` and `padding="400"` for the JSON code block. Use `<pre>` tag inside with monospace font.

**Download button implementation:**
```typescript
function downloadJson(content: object, filename: string) {
  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
```

**Tab 1 — llms.txt:**
Same pattern as Tab 0 — show content in a read-only block, "Download llms.txt" button, plus instructions:

```
How to host llms.txt:
1. Go to Shopify Admin → Online Store → Pages → Add page
2. Set handle (URL) to "llms-txt" — Shopify will create /pages/llms-txt
3. Paste the content into the page body
4. Then create a URL redirect: /.well-known/llms.txt → /pages/llms-txt

(Shopify does not allow serving files at arbitrary paths directly.
The URL redirect approach is the recommended workaround.)
```
</task>

<task id="3" wave="1">
### Add score trend sparkline to app.history.tsx

**File:** `app/routes/app.history.tsx`

**Action:** Edit

**Details:**

The history page currently shows a DataTable of all audits (most recent first). Enhance it to show per-product score trends for products audited more than once.

**Step 1 — Update the loader to group by product:**

```typescript
// In loader: fetch audits grouped by product
const auditsByProduct = await db.auditResult.groupBy({
  by: ['productId', 'productTitle'],
  where: { shopDomain },
  _count: { id: true },
});

// For products with 2+ audits, fetch the full score history
const trendData: Record<string, { score: number; date: string }[]> = {};
for (const product of auditsByProduct) {
  if (product._count.id >= 2) {
    const history = await db.auditResult.findMany({
      where: { shopDomain, productId: product.productId },
      orderBy: { createdAt: 'asc' },
      select: { score: true, createdAt: true },
      take: 10, // last 10 audits per product
    });
    trendData[product.productId] = history.map(h => ({
      score: h.score,
      date: h.createdAt.toISOString(),
    }));
  }
}
```

**Step 2 — Add recharts (check if already in package.json first):**

```bash
# Check package.json for recharts
grep -c "recharts" package.json || npm install recharts
```

If recharts is not present, use a simple SVG sparkline without a library (simpler):

```typescript
function Sparkline({ data }: { data: { score: number }[] }) {
  if (data.length < 2) return null;
  const width = 120;
  const height = 32;
  const max = Math.max(...data.map(d => d.score), 100);
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - (d.score / max) * height;
    return `${x},${y}`;
  }).join(' ');

  const lastScore = data[data.length - 1].score;
  const firstScore = data[0].score;
  const color = lastScore >= firstScore ? '#2c6e49' : '#c0392b'; // green if improving

  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" />
      <circle cx={points.split(' ').pop()?.split(',')[0]} cy={points.split(' ').pop()?.split(',')[1]} r="3" fill={color} />
    </svg>
  );
}
```

**Step 3 — Add Trend column to the DataTable:**

Modify the `rows` mapping to include a `Trend` column:
```typescript
const rows = audits.map((audit) => [
  // ... existing columns ...
  trendData[audit.productId]
    ? <Sparkline data={trendData[audit.productId]} />
    : <Text as="span" tone="subdued">—</Text>,
]);
```

Update `headings` to add `"Trend"` and `columnContentTypes` to add `"text"`.
</task>

<task id="4" wave="1">
### Add UCP Generator to app sidebar navigation

**File:** `app/routes/app.tsx`

**Action:** Edit

**Details:**

`app.tsx` is the Shopify App Bridge wrapper that defines the embedded app navigation. Read the current navigation config in this file. Add a nav item for UCP Generator.

In Shopify App Bridge (embedded app), navigation is defined via `<ui-nav-menu>` custom element or Polaris `Navigation` component.

Find the existing navigation definition and add:
```
{ label: 'UCP Generator', destination: '/app/ucp-generator', icon: DocumentIcon }
```

Import `DocumentIcon` from `@shopify/polaris-icons` if not already imported.

The nav should have this order:
1. Home (existing)
2. Batch Audit (existing — app.batch.tsx)
3. History (existing — app.history.tsx)
4. UCP Generator (new)
</task>

## Verification

- [ ] Navigating to `/app/ucp-generator` in the embedded app loads without error
- [ ] UCP manifest JSON is displayed correctly with the store's actual name and domain
- [ ] "Download ucp.json" button triggers a file download in the browser
- [ ] "Copy JSON" button copies the manifest to clipboard (brief success toast)
- [ ] llms.txt tab shows the generated content with hosting instructions
- [ ] History page shows sparklines for products with 2+ audits
- [ ] Sparkline is green when score improved, red when score declined
- [ ] "UCP Generator" nav item appears in app sidebar
