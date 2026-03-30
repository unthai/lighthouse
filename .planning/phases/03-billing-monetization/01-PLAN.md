---
phase: 03-billing-monetization
plan: 01
type: execute
wave: 1
depends_on: ["01-01"]
files_modified:
  - prisma/schema.prisma
  - app/lib/billing.server.ts
  - app/routes/api.audit.tsx
  - app/routes/api.batch-audit.tsx
autonomous: true

must_haves:
  truths:
    - "Merchants on the Free plan can run at most 1 audit per day — subsequent audits return a 402 with an upgrade prompt"
    - "Merchants on Pro plan can run batch audits; Free and Starter merchants see an upgrade prompt when accessing batch"
  artifacts:
    - path: "prisma/schema.prisma"
      provides: "ShopSubscription and DailyAuditUsage models"
      contains: "model ShopSubscription"
    - path: "app/lib/billing.server.ts"
      provides: "Shopify Billing API integration — plan checks and subscription creation"
      exports: ["getBillingPlan", "createSubscription", "cancelSubscription", "checkPlanLimit", "activateSubscription", "recordAuditUsage"]
  key_links:
    - from: "app/routes/api.audit.tsx"
      to: "app/lib/billing.server.ts"
      via: "checkPlanLimit() before running audit"
      pattern: "checkPlanLimit"
    - from: "app/routes/api.batch-audit.tsx"
      to: "app/lib/billing.server.ts"
      via: "checkPlanLimit('batch') before running batch"
      pattern: "checkPlanLimit"
---

# Plan: Billing Foundation — Schema, billing.server.ts, Limit Enforcement

## Goal

Establish the billing data layer and enforce plan limits on audit routes. Merchants on the Free plan are gated to 1 audit/day. Batch audits require Pro. This foundation is required before the UI and webhooks in Plan 02.

## Must-Haves

- [ ] `ShopSubscription` Prisma model stores each store's current plan
- [ ] `DailyAuditUsage` Prisma model persists per-day audit counts (survives server restarts)
- [ ] `billing.server.ts` exports `getBillingPlan`, `createSubscription`, `cancelSubscription`, `checkPlanLimit`, `activateSubscription`, `recordAuditUsage`
- [ ] `api.audit.tsx` calls `checkPlanLimit` — Free stores get 1 audit/day enforced
- [ ] `api.batch-audit.tsx` calls `checkPlanLimit` — Free/Starter stores see 402 with upgrade prompt

## Tasks

<task id="1" wave="1">
### Add ShopSubscription model to prisma/schema.prisma

**File:** `prisma/schema.prisma`

**Action:** Edit

**Details:**

Add this model after the existing `MutationLog` model:

```prisma
model ShopSubscription {
  id                    String    @id @default(cuid())
  shopDomain            String    @unique
  plan                  String    @default("free") // "free" | "starter" | "pro" | "agency"
  shopifySubscriptionId String?   // Shopify's GID for the active subscription
  status                String    @default("active") // "active" | "cancelled" | "pending"
  currentPeriodStart    DateTime?
  currentPeriodEnd      DateTime?
  cancelledAt           DateTime?
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt

  @@index([shopDomain])
}

model DailyAuditUsage {
  id         String   @id @default(cuid())
  shopDomain String
  date       String   // YYYY-MM-DD
  auditCount Int      @default(0)
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@unique([shopDomain, date])
  @@index([shopDomain, date])
}
```

After editing schema.prisma, run:
```bash
npx prisma generate
npx prisma migrate dev --name add_billing_models
```

`DailyAuditUsage` replaces the existing in-memory `usage-tracker.server.ts` with a DB-persisted counter. This makes limits survive server restarts.
</task>

<task id="2" wave="1">
### Create billing.server.ts — plan management and limit enforcement

**File:** `app/lib/billing.server.ts`

**Action:** Create

**Details:**

This module is the single source of truth for billing logic. It wraps the Shopify Billing API.

**Plan definitions:**
```typescript
export const PLANS = {
  free: {
    name: 'Free',
    price: 0,
    auditLimit: 1,      // audits per day
    batchEnabled: false,
    autoFixEnabled: false,
    ucpGeneratorEnabled: true,
  },
  starter: {
    name: 'Starter',
    price: 9,
    shopifyPlanId: 'Starter', // Must match plan name in createSubscription
    auditLimit: Infinity,
    batchEnabled: false,
    autoFixEnabled: true,     // Auto-Fix enabled at Starter
    ucpGeneratorEnabled: true,
  },
  pro: {
    name: 'Pro',
    price: 19,
    shopifyPlanId: 'Pro',
    auditLimit: Infinity,
    batchEnabled: true,
    autoFixEnabled: true,
    ucpGeneratorEnabled: true,
  },
} as const;
export type PlanKey = keyof typeof PLANS;
```

**`getBillingPlan(shopDomain: string): Promise<PlanKey>`**

```typescript
export async function getBillingPlan(shopDomain: string): Promise<PlanKey> {
  const sub = await prisma.shopSubscription.findUnique({ where: { shopDomain } });
  if (!sub || sub.status !== 'active') return 'free';
  return sub.plan as PlanKey;
}
```

**`createSubscription(admin, shopDomain: string, plan: 'starter' | 'pro'): Promise<string>`**

Uses the Shopify App Bridge `billing` API. Returns the confirmation URL the merchant must visit:

```typescript
export async function createSubscription(
  admin: AdminApiContext,
  shopDomain: string,
  plan: 'starter' | 'pro'
): Promise<string> {
  const planDef = PLANS[plan];

  // Use admin.billing.require() from @shopify/shopify-app-remix
  // This creates the subscription and returns a redirect URL
  const response = await admin.billing.require({
    plans: [
      {
        name: planDef.shopifyPlanId,
        amount: planDef.price,
        currencyCode: 'USD',
        interval: BillingInterval.Every30Days,
        trialDays: 7,
      }
    ],
    isTest: process.env.NODE_ENV !== 'production',
    onFailure: async () => { throw new Error('Billing not approved') },
  });

  // Upsert the subscription record as "pending" until webhook confirms
  await prisma.shopSubscription.upsert({
    where: { shopDomain },
    create: { shopDomain, plan, status: 'pending' },
    update: { plan, status: 'pending' },
  });

  return response; // This is the confirmation URL
}
```

Note: `admin.billing.require()` from `@shopify/shopify-app-remix` v3 returns a Response (redirect). Import `BillingInterval` from `@shopify/shopify-api`.

**`activateSubscription(shopDomain, shopifySubscriptionId, plan)`**

Called from billing webhook to mark subscription as active:
```typescript
export async function activateSubscription(
  shopDomain: string,
  shopifySubscriptionId: string,
  plan: PlanKey
) {
  await prisma.shopSubscription.upsert({
    where: { shopDomain },
    create: { shopDomain, plan, shopifySubscriptionId, status: 'active', currentPeriodStart: new Date() },
    update: { plan, shopifySubscriptionId, status: 'active', currentPeriodStart: new Date(), cancelledAt: null },
  });
}
```

**`cancelSubscription(shopDomain)`**

```typescript
export async function cancelSubscription(shopDomain: string) {
  await prisma.shopSubscription.updateMany({
    where: { shopDomain },
    data: { status: 'cancelled', cancelledAt: new Date() },
  });
}
```

**`checkPlanLimit(shopDomain, feature: 'audit' | 'batch' | 'autofix')`**

```typescript
export type LimitCheck = { allowed: true } | { allowed: false; reason: string; upgradeRequired: PlanKey };

export async function checkPlanLimit(shopDomain: string, feature: 'audit' | 'batch' | 'autofix'): Promise<LimitCheck> {
  const plan = await getBillingPlan(shopDomain);
  const planDef = PLANS[plan];

  if (feature === 'batch' && !planDef.batchEnabled) {
    return { allowed: false, reason: 'Batch audits require the Pro plan.', upgradeRequired: 'pro' };
  }

  if (feature === 'autofix' && !planDef.autoFixEnabled) {
    return { allowed: false, reason: 'Auto-Fix requires the Starter plan or above.', upgradeRequired: 'starter' };
  }

  if (feature === 'audit' && planDef.auditLimit !== Infinity) {
    // Check daily usage from DB
    const today = new Date().toISOString().split('T')[0];
    const usage = await prisma.dailyAuditUsage.findUnique({
      where: { shopDomain_date: { shopDomain, date: today } },
    });
    const count = usage?.auditCount ?? 0;
    if (count >= planDef.auditLimit) {
      return {
        allowed: false,
        reason: `Free plan allows ${planDef.auditLimit} audit per day. Upgrade to Starter for unlimited audits.`,
        upgradeRequired: 'starter',
      };
    }
  }

  return { allowed: true };
}

export async function recordAuditUsage(shopDomain: string) {
  const today = new Date().toISOString().split('T')[0];
  await prisma.dailyAuditUsage.upsert({
    where: { shopDomain_date: { shopDomain, date: today } },
    create: { shopDomain, date: today, auditCount: 1 },
    update: { auditCount: { increment: 1 } },
  });
}
```
</task>

<task id="3" wave="1">
### Enforce plan limits in api.audit.tsx and api.batch-audit.tsx

**File:** `app/routes/api.audit.tsx`, `app/routes/api.batch-audit.tsx`

**Action:** Edit both files

**Details:**

**In `api.audit.tsx` (the action function):**

After `const shopDomain = session.shop;`, add:

```typescript
import { checkPlanLimit, recordAuditUsage } from '../lib/billing.server';

// Check plan limit before running audit
const limitCheck = await checkPlanLimit(shopDomain, 'audit');
if (!limitCheck.allowed) {
  return json(
    {
      success: false,
      error: limitCheck.reason,
      upgradeRequired: limitCheck.upgradeRequired,
      upgradeUrl: '/app/pricing',
    },
    { status: 402 }
  );
}
```

After a successful audit completes (before the final `return json({ ... })`):
```typescript
await recordAuditUsage(shopDomain);
```

**In `api.batch-audit.tsx` (the action function):**

Same pattern — add `checkPlanLimit(shopDomain, 'batch')` after getting the session. A 402 response with `upgradeRequired: 'pro'` and `upgradeUrl: '/app/pricing'`.

**In `app.audit.$productId.tsx`:**

When the audit fetcher receives a 402 response, show a Polaris `Banner` tone="warning":
```
You've used your 1 free audit today.
[Upgrade to Starter — $9/mo] to run unlimited audits.
```
The upgrade button navigates to `/app/pricing`.
</task>

## Verification

- [ ] Running 2 audits on a Free plan: second audit returns 402 with upgrade prompt
- [ ] Starter merchant attempting batch audit sees 402 with "requires Pro" message
- [ ] Daily usage resets at midnight (verified by changing `DailyAuditUsage.date` in DB and re-testing)
- [ ] `ShopSubscription` and `DailyAuditUsage` tables exist in DB after migration

<output>
After completion, create `.planning/phases/03-billing-monetization/03-01-SUMMARY.md`
</output>
