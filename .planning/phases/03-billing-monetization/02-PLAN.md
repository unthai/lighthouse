---
phase: 03-billing-monetization
plan: 02
type: execute
wave: 2
depends_on: ["03-01"]
files_modified:
  - app/routes/app.pricing.tsx
  - app/routes/app.billing.tsx
  - app/routes/webhooks.tsx
autonomous: true

must_haves:
  truths:
    - "Merchants can click 'Upgrade to Starter' and are redirected to Shopify's billing confirmation page"
    - "After confirming, the subscription is active and the merchant can run unlimited single-product audits"
    - "When an app is uninstalled, the subscription is cancelled and no further charges occur"
  artifacts:
    - path: "app/routes/app.pricing.tsx"
      provides: "Plan comparison + upgrade CTAs"
      exports: ["loader", "default"]
    - path: "app/routes/app.billing.tsx"
      provides: "Subscription management page"
      exports: ["loader", "action", "default"]
  key_links:
    - from: "app/routes/app.billing.tsx"
      to: "Shopify Billing API"
      via: "admin.billing.require()"
      pattern: "billing.require"
    - from: "app/routes/webhooks.tsx"
      to: "app/lib/billing.server.ts"
      via: "cancelSubscription on app/uninstalled"
      pattern: "cancelSubscription"
---

# Plan: Billing UI + Webhooks

## Goal

Merchants can view their plan, upgrade via Shopify's billing confirmation flow, and the app handles billing lifecycle webhooks (subscription updates and app uninstall).

## Must-Haves

- [ ] `app.pricing.tsx` shows 3-column plan comparison table with Upgrade CTAs
- [ ] `app.billing.tsx` shows current plan status, usage meter, and Cancel button
- [ ] `webhooks.tsx` handles `APP_SUBSCRIPTIONS_UPDATE` to activate/cancel subscriptions
- [ ] `webhooks.tsx` handles `APP_UNINSTALLED` to cancel subscription and clean up sessions
- [ ] "Billing" nav item added to app.tsx (between History and UCP Generator)

## Tasks

<task id="1" wave="1">
### Create app.pricing.tsx and app.billing.tsx

**File:** `app/routes/app.pricing.tsx`, `app/routes/app.billing.tsx`

**Action:** Create both files

**Details:**

Requires `getBillingPlan`, `createSubscription`, `cancelSubscription` from `app/lib/billing.server.ts` (created in 03-01).

**`app.pricing.tsx` — Plan comparison page:**

Loader: fetches current plan via `getBillingPlan(shopDomain)`.

UI: Three-column pricing table using Polaris `Layout.Section` (1/3 width each).

```
┌─────────────┬─────────────┬─────────────┐
│    FREE     │  STARTER    │    PRO      │
│     $0      │   $9/mo     │   $19/mo    │
├─────────────┼─────────────┼─────────────┤
│ 1 audit/day │  Unlimited  │  Unlimited  │
│ Full scores │  audits     │  audits     │
│ Gap reports │  Auto-Fix   │  Auto-Fix   │
│ UCP Gen     │  History    │  Batch scan │
│             │  UCP Gen    │  UCP Gen    │
│             │  7-day trial│  7-day trial│
├─────────────┼─────────────┼─────────────┤
│  [Current]  │  [Upgrade]  │  [Upgrade]  │
└─────────────┴─────────────┴─────────────┘
```

"Upgrade" button POSTs to `/app/billing` with `{ plan: 'starter' }` or `{ plan: 'pro' }`.

If merchant is already on Starter and views Starter column, show "Current plan" badge (Polaris `Badge` tone="success") instead of Upgrade button.

**`app.billing.tsx` — Subscription management:**

Loader: `getBillingPlan`, `DailyAuditUsage` count for today.

Action: handles POST `{ intent: 'upgrade', plan: 'starter' | 'pro' }` by calling `createSubscription()` and returning the redirect URL. The route then returns a `redirect(confirmationUrl)`.

Also handles POST `{ intent: 'cancel' }` by calling `cancelSubscription()` and showing a confirmation.

UI:
- Current plan badge
- Usage meter: "1 / 1 audits used today" (for free plan) as a Polaris `ProgressBar`
- "Upgrade" button linking to `/app/pricing`
- If paid plan: "Cancel subscription" button (shows a confirmation Modal before cancelling)
- Plan features list (icon checkmarks)

Add "Billing" to the app nav in `app.tsx` (between History and UCP Generator).
</task>

<task id="2" wave="1">
### Handle billing webhooks in webhooks.tsx

**File:** `app/routes/webhooks.tsx`

**Action:** Edit

**Details:**

Read `webhooks.tsx`. It currently handles `products/create` and `products/update`. Add handlers for billing and app lifecycle events.

Shopify sends these topics relevant to billing:
- `APP_SUBSCRIPTIONS_UPDATE` — fires when subscription status changes (active, cancelled, etc.)
- `APP_UNINSTALLED` — fires when merchant uninstalls the app

**In the webhook handler switch/if block, add:**

```typescript
case 'APP_SUBSCRIPTIONS_UPDATE': {
  const payload = JSON.parse(body) as {
    app_subscription: {
      admin_graphql_api_id: string;
      name: string; // "Starter" or "Pro"
      status: string; // "ACTIVE", "CANCELLED", "DECLINED"
    };
    shop_domain: string;
  };

  const { app_subscription, shop_domain } = payload;

  if (app_subscription.status === 'ACTIVE') {
    const plan = app_subscription.name.toLowerCase() as 'starter' | 'pro';
    await activateSubscription(shop_domain, app_subscription.admin_graphql_api_id, plan);
  } else if (app_subscription.status === 'CANCELLED' || app_subscription.status === 'DECLINED') {
    await cancelSubscription(shop_domain);
  }
  break;
}

case 'APP_UNINSTALLED': {
  const payload = JSON.parse(body) as { domain: string };
  await cancelSubscription(payload.domain);
  // Also clean up sessions
  await prisma.session.deleteMany({ where: { shop: payload.domain } });
  break;
}
```

Also add to `shopify.app.toml`:
```toml
[[webhooks.subscriptions]]
topics = ["app_subscriptions/update"]
uri = "/webhooks"

[[webhooks.subscriptions]]
topics = ["app/uninstalled"]
uri = "/webhooks"
```

Note: The Shopify CLI handles HMAC verification automatically via `authenticate.webhook(request)`. Do not add manual HMAC verification.
</task>

## Verification

- [ ] New install on a fresh store shows plan as "free" in `/app/billing`
- [ ] Clicking "Upgrade to Starter" redirects to Shopify's billing confirmation page
- [ ] After confirming, `ShopSubscription` row shows `status: 'active'`, `plan: 'starter'`
- [ ] Starter merchant can run unlimited single-product audits without 402
- [ ] When app is uninstalled, `ShopSubscription.status` becomes `'cancelled'`
- [ ] `/app/pricing` renders 3-column plan table without JS errors

<output>
After completion, create `.planning/phases/03-billing-monetization/03-02-SUMMARY.md`
</output>
