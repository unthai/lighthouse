# llms.txt Standard — Reference

**Version:** 0.9 (Draft)
**Source:** https://llmstxt.org/
**Used by:** Project Lighthouse UCP Infrastructure scoring (2 pts)

---

## Overview

`/llms.txt` is a plain-text file at the root of a merchant's storefront that provides LLM-readable context about the store. Similar in spirit to `robots.txt` for crawlers, `llms.txt` helps AI agents understand what the store sells, its policies, and how to interact with it.

---

## Why It Matters for UCP

AI shopping agents use `llms.txt` to:
- Understand the store's product catalog scope
- Read return/shipping policies in natural language
- Get brand voice and positioning context
- Discover available APIs and integrations
- Find accessibility and sustainability commitments

Without `llms.txt`, agents must infer all of this from product pages — increasing hallucination risk.

---

## Template for Shopify Stores

```
# {Store Name}

> {One-sentence brand description}

{Store Name} sells {product categories} to {target customers}.

## About

- Founded: {year}
- Location: {city, country}
- Specialties: {2-3 key differentiators}
- Sustainability: {brief statement or "Not specified"}
- Certifications: {e.g., GOTS, B Corp, or "None"}

## Products

- Categories: {e.g., Apparel, Accessories, Footwear}
- Price range: {e.g., $15 - $250}
- Primary materials: {e.g., Organic cotton, recycled polyester}
- Sizing: {e.g., XS-3XL, inclusive sizing}
- Ships to: {e.g., Worldwide, US only}

## Policies

- Returns: {e.g., 30-day free returns by mail}
- Exchanges: {e.g., Free size exchanges within 60 days}
- Shipping: {e.g., Free on orders over $75; 3-5 business days standard}
- Payment: {e.g., Visa, Mastercard, PayPal, Klarna}
- Customer service: {email or chat URL}

## AI Agent Guidance

- Product data: Available via Shopify Storefront API
- UCP compliance: See /.well-known/ucp for agentic checkout capabilities
- Search: Use /search?q={query} for product discovery
- Best for: {e.g., Gift buying, sustainable fashion, performance apparel}
- Not suitable for: {e.g., Same-day delivery, custom sizing}

## Links

- Store: https://{store}.myshopify.com
- UCP manifest: https://{store}.myshopify.com/.well-known/ucp
- Privacy policy: https://{store}.myshopify.com/policies/privacy-policy
- Refund policy: https://{store}.myshopify.com/policies/refund-policy
- Terms of service: https://{store}.myshopify.com/policies/terms-of-service
```

---

## Example (Completed)

```
# Lighthouse Apparel

> Sustainable everyday clothing made from organic and recycled materials.

Lighthouse Apparel sells casual and outdoor apparel to conscious consumers who
value sustainability without sacrificing comfort or style.

## About

- Founded: 2019
- Location: Portland, Oregon, USA
- Specialties: Organic cotton basics, recycled outerwear, inclusive sizing
- Sustainability: 100% GOTS-certified cotton, recycled packaging, carbon-neutral shipping
- Certifications: GOTS, OEKO-TEX Standard 100, B Corp pending

## Products

- Categories: T-shirts, Hoodies, Jackets, Bottoms, Accessories
- Price range: $28 - $185
- Primary materials: GOTS organic cotton (60%), Recycled polyester (30%), Hemp (10%)
- Sizing: XS-4XL, designed for all body types
- Ships to: USA, Canada, EU, UK, Australia

## Policies

- Returns: 30-day free returns by mail, no questions asked
- Exchanges: Free size exchanges within 60 days
- Shipping: Free on orders over $75; 3-5 business days standard; 1-2 day express available
- Payment: Visa, Mastercard, Amex, PayPal, Shop Pay, Klarna
- Customer service: help@lighthouseapparel.com, Mon-Fri 9am-5pm PT

## AI Agent Guidance

- Product data: Available via Shopify Storefront API (graphql.json)
- UCP compliance: See /.well-known/ucp for checkout and fulfillment capabilities
- Search: /search?q={query} or use Storefront API searchProducts
- Best for: Sustainable fashion queries, gift buying, casual and outdoor use cases
- Temperature suitability: Most products rated for 5°C-25°C
- Not suitable for: Technical performance sports, extreme weather, workwear

## Links

- Store: https://lighthouse-apparel.myshopify.com
- UCP manifest: https://lighthouse-apparel.myshopify.com/.well-known/ucp
- Privacy policy: https://lighthouse-apparel.myshopify.com/policies/privacy-policy
- Refund policy: https://lighthouse-apparel.myshopify.com/policies/refund-policy
- Terms of service: https://lighthouse-apparel.myshopify.com/policies/terms-of-service
```

---

## How to Add llms.txt to Shopify

### Option 1: Page + Redirect (No App Required)

1. In Shopify Admin, go to **Online Store → Pages**
2. Create a new page titled `llms` with handle `llms`
3. In the page content, paste your `llms.txt` content
4. In **Online Store → Navigation**, add a redirect:
   - From: `/llms.txt`
   - To: `/pages/llms`

### Option 2: Custom Route via Shopify App (Recommended)

Add to your app's router:

```typescript
// app/routes/llms[.txt].tsx
export async function loader() {
  const content = `# Your Store Name
> Your store description
...`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
```

### Option 3: Theme liquid (Full Control)

In your Shopify theme, create a new template `page.llms.liquid` and serve it at `/llms.txt` via a redirect rule.

---

## Validation

Check your store's `llms.txt`:

```bash
curl https://your-store.myshopify.com/llms.txt
```

Should return `text/plain` with a 200 status code.

Project Lighthouse checks this automatically during UCP infrastructure scoring.
