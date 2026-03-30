import type { ShopifyProduct, AuditResult, SimGymResult } from "./types";

// Deliberately "bad" product — missing most UCP fields to showcase gaps
export const MOCK_PRODUCT: ShopifyProduct = {
  id: "gid://shopify/Product/8142396547234",
  title: "Classic Pullover Hoodie",
  description: "A comfortable pullover hoodie made from soft materials. Great for everyday wear. Available in multiple colors and sizes.",
  descriptionHtml: "<p>A comfortable pullover hoodie made from soft materials. Great for everyday wear.</p>",
  tags: ["hoodie", "casual", "pullover"],
  vendor: "Generic Brand",
  productType: "Apparel",
  handle: "classic-pullover-hoodie",
  status: "ACTIVE",
  seo: { title: null, description: null },
  metafields: [
    { namespace: "custom", key: "material", value: "Cotton blend", type: "single_line_text_field" },
  ],
  variants: [
    { id: "gid://shopify/ProductVariant/44112345678901", sku: null, price: "49.99", compareAtPrice: null, availableForSale: true, inventoryQuantity: 24, barcode: null, selectedOptions: [{ name: "Color", value: "Black" }, { name: "Size", value: "M" }] },
    { id: "gid://shopify/ProductVariant/44112345678902", sku: null, price: "49.99", compareAtPrice: null, availableForSale: true, inventoryQuantity: 18, barcode: null, selectedOptions: [{ name: "Color", value: "Black" }, { name: "Size", value: "L" }] },
    { id: "gid://shopify/ProductVariant/44112345678903", sku: null, price: "49.99", compareAtPrice: null, availableForSale: false, inventoryQuantity: 0, barcode: null, selectedOptions: [{ name: "Color", value: "Navy" }, { name: "Size", value: "S" }] },
  ],
  media: [
    { url: "https://cdn.shopify.com/s/files/1/0000/0001/products/hoodie-black-front.jpg", altText: "Black hoodie front view", mediaContentType: "IMAGE" },
  ],
  onlineStoreUrl: "https://mock-store.myshopify.com/products/classic-pullover-hoodie",
  totalInventory: 42,
};

export const MOCK_AUDIT: AuditResult = {
  productId: "gid://shopify/Product/8142396547234",
  productTitle: "Classic Pullover Hoodie",
  shopDomain: "mock-store.myshopify.com",
  score: 22,
  scoreBreakdown: {
    structuredData: { score: 5, max: 25 },
    productIdentifiers: { score: 0, max: 15 },
    aiSemantics: { score: 0, max: 30 },
    shipping: { score: 0, max: 15 },
    returns: { score: 0, max: 10 },
    ucpInfrastructure: { score: 2, max: 5 },
  },
  gaps: [
    { field: "schema:gtin14", category: "Product Identifiers", severity: "critical", description: "No GTIN/barcode on any variant. AI agents cannot match this product across Google Shopping or cross-platform catalogs.", suggestedValue: "09876543210001 (generate via GS1 or your supplier)", pointsLost: 10, graphqlMutation: `mutation {\n  productVariantUpdate(input: {\n    id: "gid://shopify/ProductVariant/44112345678901",\n    barcode: "09876543210001"\n  }) {\n    productVariant { id barcode }\n    userErrors { field message }\n  }\n}` },
    { field: "ucp:useCaseContext", category: "AI Semantics", severity: "critical", description: "No use-case context. AI agents cannot answer queries like 'Find me a hoodie for camping in Scotland in October' without knowing when and where this product is appropriate.", suggestedValue: "Suitable for casual everyday wear, outdoor events, and lounging. Best for temperatures 5°C–18°C. Not recommended for heavy rain.", pointsLost: 10, graphqlMutation: `mutation {\n  productUpdate(input: {\n    id: "gid://shopify/Product/8142396547234",\n    metafields: [{ namespace: "ucp", key: "use_case_context", value: "Suitable for casual everyday wear, outdoor events, and lounging. Best for 5°C–18°C.", type: "multi_line_text_field" }]\n  }) { product { id } userErrors { field message } }\n}` },
    { field: "ucp:careInstructions", category: "AI Semantics", severity: "high", description: "No care instructions. Agents cannot answer 'Is this machine washable?' or 'Can I tumble dry this?'", suggestedValue: "Machine wash cold, inside out. Tumble dry low. Do not bleach. Do not iron printed areas.", pointsLost: 8, graphqlMutation: `mutation {\n  productUpdate(input: {\n    id: "gid://shopify/Product/8142396547234",\n    metafields: [{ namespace: "ucp", key: "care_instructions", value: "Machine wash cold, inside out. Tumble dry low. Do not bleach.", type: "multi_line_text_field" }]\n  }) { product { id } userErrors { field message } }\n}` },
    { field: "schema:shippingDetails", category: "Shipping", severity: "critical", description: "No OfferShippingDetails on any variant. AI agents BLOCK purchases without knowing delivery cost and ETA.", suggestedValue: "Free shipping on orders over $50. Standard delivery 3-5 business days.", pointsLost: 8 },
    { field: "ucp:fitGuidance", category: "AI Semantics", severity: "high", description: "No fit or sizing guidance. Gift buyers and uncertain shoppers cannot proceed confidently.", suggestedValue: "Regular unisex fit. Runs true to size. Size up for oversized look.", pointsLost: 7, graphqlMutation: `mutation {\n  productUpdate(input: {\n    id: "gid://shopify/Product/8142396547234",\n    metafields: [{ namespace: "ucp", key: "fit_guidance", value: "Regular unisex fit. Runs true to size. Size up for oversized look.", type: "multi_line_text_field" }]\n  }) { product { id } userErrors { field message } }\n}` },
    { field: "schema:hasMerchantReturnPolicy", category: "Returns", severity: "critical", description: "No return policy declared. This is the #1 agent purchase blocker.", suggestedValue: "30-day free return window, return by mail, no restocking fee.", pointsLost: 6 },
    { field: "schema:sku", category: "Product Identifiers", severity: "medium", description: "No SKU on any variant. Required for inventory queries and order tracking.", suggestedValue: "HOODIE-CLK-BLK-M, HOODIE-CLK-BLK-L, HOODIE-CLK-NVY-S", pointsLost: 5 },
    { field: "ucp:temperatureRange", category: "AI Semantics", severity: "medium", description: "No temperature range. Agents cannot handle seasonal or location queries.", suggestedValue: "5°C to 18°C", pointsLost: 5, graphqlMutation: `mutation {\n  productUpdate(input: {\n    id: "gid://shopify/Product/8142396547234",\n    metafields: [{ namespace: "ucp", key: "temperature_range", value: "5°C to 18°C", type: "single_line_text_field" }]\n  }) { product { id } userErrors { field message } }\n}` },
    { field: "schema:priceValidUntil", category: "Shipping", severity: "medium", description: "No priceValidUntil. Agents may treat price as stale.", suggestedValue: "2026-12-31", pointsLost: 3 },
    { field: "/.well-known/ucp", category: "UCP Infrastructure", severity: "high", description: "No UCP manifest. AI agents cannot discover checkout capabilities — browse-only mode.", suggestedValue: "Publish a UCP manifest at /.well-known/ucp. See docs/ucp_standard.md.", pointsLost: 3 },
  ],
  topMutations: [
    `# Fix 1: Add GTIN to variants\nmutation AddGtins {\n  productVariantUpdate(input: { id: "gid://shopify/ProductVariant/44112345678901", barcode: "09876543210001" }) {\n    productVariant { id barcode }\n    userErrors { field message }\n  }\n}`,
    `# Fix 2: Add UCP use-case context\nmutation AddUseCaseContext {\n  productUpdate(input: { id: "gid://shopify/Product/8142396547234", metafields: [{ namespace: "ucp", key: "use_case_context", value: "Suitable for casual everyday wear, outdoor events. Best for 5°C–18°C.", type: "multi_line_text_field" }] }) { product { id } userErrors { field message } }\n}`,
    `# Fix 3: Add care instructions\nmutation AddCareInstructions {\n  productUpdate(input: { id: "gid://shopify/Product/8142396547234", metafields: [{ namespace: "ucp", key: "care_instructions", value: "Machine wash cold, inside out. Tumble dry low. Do not bleach.", type: "multi_line_text_field" }] }) { product { id } userErrors { field message } }\n}`,
    `# Fix 4: Add fit guidance\nmutation AddFitGuidance {\n  productUpdate(input: { id: "gid://shopify/Product/8142396547234", metafields: [{ namespace: "ucp", key: "fit_guidance", value: "Regular unisex fit. Runs true to size. Size up for oversized look.", type: "multi_line_text_field" }] }) { product { id } userErrors { field message } }\n}`,
    `# Fix 5: Add temperature range\nmutation AddTemperatureRange {\n  productUpdate(input: { id: "gid://shopify/Product/8142396547234", metafields: [{ namespace: "ucp", key: "temperature_range", value: "5°C to 18°C", type: "single_line_text_field" }] }) { product { id } userErrors { field message } }\n}`,
  ],
  ucpManifestFound: false,
  llmsTxtFound: false,
  geminiAnalysis: "This product has critical AI readability gaps that would cause most AI shopping agents to skip or require multiple follow-up questions. The most urgent fixes are: (1) adding GTIN barcodes to all variants for cross-platform matching, (2) declaring shipping details and return policy so agents can complete transactions, and (3) adding UCP semantic metafields so agents can confidently answer customer queries.",
  acpScore: 58,
  acpGaps: [
    { field: "acp:gtin", description: "No GTIN/barcode on any variant. ChatGPT Shopping cannot match or verify this product without barcodes.", severity: "critical", pointsLost: 15 },
    { field: "acp:returnPolicy", description: "No return policy found in product metafields. Stripe-powered checkout via ChatGPT requires clear return terms for buyer protection.", severity: "critical", pointsLost: 10 },
    { field: "acp:seoTitle", description: "No SEO title set. ChatGPT uses the SEO title for product discovery and recommendation context.", severity: "medium", pointsLost: 5 },
    { field: "acp:seoDescription", description: "No SEO description set. A concise SEO description helps ChatGPT understand product positioning and match shopper intent.", severity: "medium", pointsLost: 5 },
    { field: "acp:shipping", description: "No shipping information in metafields. ChatGPT Shopping needs delivery cost and ETA to complete purchases.", severity: "high", pointsLost: 5 },
    { field: "acp:images", description: "Only 1 product image. ChatGPT Shopping provides a better experience with at least 2 images (front + detail).", severity: "medium", pointsLost: 4 },
  ],
  analyzedAt: new Date().toISOString(),
  isMock: true,
};

export const MOCK_SIMGYM: SimGymResult = {
  productId: "gid://shopify/Product/8142396547234",
  shopDomain: "mock-store.myshopify.com",
  personas: [
    { persona: "Discovery", query: "Can an AI agent find and identify this product?", decision: "PARTIAL", reason: "Product has a title and vendor but no GTIN/barcode on any variant. AI agents cannot cross-reference this product across Google Shopping, ChatGPT, or other platforms. SKUs are also missing.", missingFields: ["GTIN/barcode", "SKU", "product category"], confidence: 0.35 },
    { persona: "Recommendation", query: "Can an AI agent confidently recommend this product?", decision: "BLOCKED", reason: "Description is too generic ('comfortable', 'everyday wear'). No structured attributes beyond basic options. No reviews or ratings. An AI agent cannot confidently match this to a specific customer query.", missingFields: ["detailed description", "structured attributes", "reviews/ratings", "material specifics"], confidence: 0.12 },
    { persona: "Transaction", query: "Can an AI agent complete the purchase?", decision: "BLOCKED", reason: "No shipping details declared. No UCP manifest found — store is browse-only for AI agents. Price is set but no delivery time or cost is available.", missingFields: ["shipping details", "delivery time", "UCP manifest", "price expiration"], confidence: 0.10 },
    { persona: "Post-Purchase", query: "Can an AI agent handle returns and support?", decision: "BLOCKED", reason: "No return policy found in structured data. No return method specified. An AI agent would refuse to complete this purchase without knowing the return terms.", missingFields: ["return policy", "return method", "support contact"], confidence: 0.05 },
  ],
  overallReadiness: 13,
  analyzedAt: new Date().toISOString(),
  isMock: true,
};
