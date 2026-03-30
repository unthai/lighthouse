---
phase: 02-auto-fix-ucp
plan: 01
type: execute
wave: 2
depends_on: ["01-01"]
files_modified:
  - app/lib/metafield-autofill.server.ts
  - app/routes/app.audit.$productId.tsx
  - app/components/AutofillPanel.tsx
autonomous: true

must_haves:
  truths:
    - "Merchant sees a 'Generate' button next to each UCP metafield gap in the audit report"
    - "Clicking Generate calls /api/autofill and shows AI-generated content in an editable text area"
    - "Merchant can review the suggestion and click 'Apply' to write it to Shopify via the metafields API"
    - "A before/after diff is shown before the merchant confirms the write"
    - "Apply sends a POST to /api/apply-mutation and the metafield appears in Shopify Admin within 5 seconds"
  artifacts:
    - path: "app/lib/metafield-autofill.server.ts"
      provides: "AI suggestion generation — Gemini primary"
      exports: ["generateMetafieldSuggestions"]
    - path: "app/routes/api.autofill.tsx"
      provides: "POST /api/autofill endpoint"
      exports: ["action"]
    - path: "app/components/AutofillPanel.tsx"
      provides: "Per-gap Generate + Apply UI"
  key_links:
    - from: "app/components/AutofillPanel.tsx"
      to: "/api/autofill"
      via: "useFetcher POST"
      pattern: "fetcher.submit.*api/autofill"
    - from: "app/routes/api.apply-mutation.tsx"
      to: "Shopify Admin API"
      via: "admin.graphql mutation"
      pattern: "metafieldsSet"
---

# Plan: Auto-Fix — Per-Gap Generate + Apply

## Goal

Merchants can fix individual UCP metafield gaps in one click: click Generate, review the AI suggestion, click Apply — the metafield is written to Shopify.

## Must-Haves

- [ ] `/api/autofill` POST returns suggestions for all UCP metafield gaps in a product's latest audit
- [ ] `AutofillPanel` component shows suggestions with editable text area + confidence badge
- [ ] "Apply" button in AutofillPanel sends to `/api/apply-mutation` and shows success/error toast
- [ ] `metafield-autofill.server.ts` uses Gemini 2.5 Pro (already implemented) — no change needed to AI logic
- [ ] After applying, audit score UI refreshes to show updated score (re-run audit via fetcher)

## Tasks

<task id="1" wave="1">
### Verify and complete api.apply-mutation.tsx

**File:** `app/routes/api.apply-mutation.tsx`

**Action:** Edit (verify existing implementation is complete and correct)

**Details:**

This route already exists. Read its current implementation and verify it does the following:

1. Accepts POST with JSON body: `{ productId: string, namespace: string, key: string, type: string, value: string }`
2. Calls `authenticate.admin(request)` to get `admin` session
3. Executes the `metafieldsSet` GraphQL mutation via `admin.graphql()`:
   ```graphql
   mutation MetafieldsSet($metafields: [MetafieldsSetInput!]!) {
     metafieldsSet(metafields: $metafields) {
       metafields {
         id
         namespace
         key
         value
       }
       userErrors {
         field
         message
         code
       }
     }
   }
   ```
   Variables:
   ```json
   {
     "metafields": [{
       "ownerId": "gid://shopify/Product/NUMERIC_ID",
       "namespace": "ucp",
       "key": "use_case_context",
       "type": "multi_line_text_field",
       "value": "..."
     }]
   }
   ```
4. If `userErrors` is non-empty, returns `{ success: false, errors: [...] }` with status 422
5. On success, logs to `MutationLog` table in Prisma: `{ shopDomain, productId, mutationText, success: true }`
6. Returns `{ success: true, metafieldId: "..." }`

If the route is missing any of these steps, add them. The Prisma `MutationLog` model already exists in schema.prisma.

Also verify: the route uses `buildSafeProductUpdateMutation()` from `mutation-validator.server.ts` rather than raw string interpolation. If it uses raw strings, replace with the safe builder.
</task>

<task id="2" wave="1">
### Build AutofillPanel component — per-gap Generate + Diff + Apply UI

**File:** `app/components/AutofillPanel.tsx`

**Action:** Edit (this component exists — read it first, then enhance)

**Details:**

The `AutofillPanel` component is already imported in `app.audit.$productId.tsx`. Read its current state. It likely shows a basic list. Enhance it to:

**State management:**
```typescript
type SuggestionState = {
  status: 'idle' | 'loading' | 'ready' | 'applying' | 'applied' | 'error';
  value: string;        // current editable value (starts as suggestedValue)
  originalValue: string; // previous metafield value (empty string if none)
  confidence: number;
  error?: string;
};
```

**UI structure per gap (one section per UCP gap that has a suggestion):**

```
┌─────────────────────────────────────────────────────────┐
│ ucp:useCaseContext                    [Confidence: 87%] │
│                                                          │
│ BEFORE (current value):                                  │
│ (empty — not set)                                        │
│                                                          │
│ AFTER (AI suggestion):                                   │
│ ┌──────────────────────────────────────────────────────┐│
│ │ Perfect for casual weekend outings and light...      ││  ← editable textarea
│ └──────────────────────────────────────────────────────┘│
│                                                          │
│                           [Edit]  [Apply to Shopify]    │
└─────────────────────────────────────────────────────────┘
```

**Polaris components to use:**
- `Card` wrapping each suggestion
- `Text` for labels ("BEFORE", "AFTER")
- `Box` with `background="bg-surface-secondary"` for the "before" value
- `TextField` (multiline) for the editable suggestion
- `Badge` for confidence (tone="success" if ≥80%, "attention" if 60-79%, "critical" if <60%)
- `Button` variant="primary" for "Apply to Shopify"
- `Banner` tone="success" after successful apply: "Metafield saved — re-run audit to see updated score"

**Fetcher for Apply:**
```typescript
const applyFetcher = useFetcher();
// POST to /api/apply-mutation
applyFetcher.submit(
  JSON.stringify({ productId, namespace, key, type, value: editedValue }),
  { method: 'POST', action: '/api/apply-mutation', encType: 'application/json' }
);
```

**Generate all button:**
At the top of the panel, add a "Generate All Suggestions" button that POSTs to `/api/autofill` with `{ productId }`. This populates suggestions for all UCP gaps at once.

Existing fetcher pattern: the component probably already has a fetcher for the autofill POST — keep that, just enhance the display.
</task>

<task id="3" wave="1">
### Wire AutofillPanel into app.audit.$productId.tsx

**File:** `app/routes/app.audit.$productId.tsx`

**Action:** Edit

**Details:**

`AutofillPanel` is already imported and rendered in this route. Read the current implementation (already read — line 26 shows the import). Verify the following wiring is correct:

1. `AutofillPanel` is rendered AFTER the `GapTable` section — only shown when `auditResult` is loaded
2. Props passed to AutofillPanel:
   ```typescript
   <AutofillPanel
     productId={productId}
     gaps={auditResult.gaps}
     isMockMode={isMockMode}
   />
   ```
3. If `isMockMode=true`, AutofillPanel shows a Polaris `Banner` tone="warning": "Auto-fix requires a Gemini API key. Add GEMINI_API_KEY to your .env to enable."

4. After a successful Apply action (applyFetcher.state transitions from "submitting" → "idle" with success data), trigger a re-fetch of the audit to refresh the score. Use:
   ```typescript
   useEffect(() => {
     if (applyFetcher.data?.success) {
       // Re-run audit to reflect updated metafields
       auditFetcher.submit({ productId }, { method: 'POST', action: '/api/audit' });
     }
   }, [applyFetcher.data]);
   ```
   (Where `auditFetcher` is the existing fetcher already used on this page to run audits)
</task>

## Verification

- [ ] On the audit page for a product with UCP gaps, clicking "Generate All Suggestions" populates suggestions
- [ ] Each suggestion shows the before value (empty or existing) and the AI-generated after value
- [ ] Editing the text area and clicking "Apply to Shopify" sends the mutation
- [ ] After Apply, Shopify Admin shows the updated metafield under Products → [Product] → Metafields
- [ ] `MutationLog` table has a record with `success: true` for the applied mutation
- [ ] In mock mode, AutofillPanel shows a warning banner instead of the Generate button
