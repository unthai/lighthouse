import type { ShopifyProduct, AcpGap, AcpCheckResult } from "./types";

export type { AcpCheckResult };

/**
 * Evaluate a product's readiness for ACP (Agentic Commerce Protocol),
 * the OpenAI + Stripe standard for ChatGPT Shopping.
 *
 * Scoring breakdown (100 points):
 *   Product Data Quality  — 40 pts
 *   Commerce Readiness    — 35 pts
 *   Discovery             — 25 pts
 */
export async function checkAcpReadiness(
  product: ShopifyProduct,
  _shopDomain: string,
): Promise<AcpCheckResult> {
  const gaps: AcpGap[] = [];
  let score = 0;

  // ── Product Data Quality (40 pts) ──────────────────────────────────

  // Valid GTIN on all variants (15 pts)
  const variantsWithGtin = product.variants.filter(
    (v) => v.barcode && v.barcode.trim().length > 0,
  );
  if (
    variantsWithGtin.length === product.variants.length &&
    product.variants.length > 0
  ) {
    score += 15;
  } else if (variantsWithGtin.length > 0) {
    const partial = Math.round(
      (variantsWithGtin.length / product.variants.length) * 15,
    );
    score += partial;
    gaps.push({
      field: "acp:gtin",
      description: `Only ${variantsWithGtin.length}/${product.variants.length} variants have GTIN barcodes. ChatGPT Shopping requires GTINs for cross-platform product matching.`,
      severity: "critical",
      pointsLost: 15 - partial,
    });
  } else {
    gaps.push({
      field: "acp:gtin",
      description:
        "No GTIN/barcode on any variant. ChatGPT Shopping cannot match or verify this product without barcodes.",
      severity: "critical",
      pointsLost: 15,
    });
  }

  // Complete variant options — size, color clearly labeled (10 pts)
  const optionNames = new Set<string>();
  product.variants.forEach((v) =>
    v.selectedOptions.forEach((o) => optionNames.add(o.name.toLowerCase())),
  );
  const hasSize = optionNames.has("size");
  const hasColor = optionNames.has("color") || optionNames.has("colour");
  if (hasSize && hasColor) {
    score += 10;
  } else if (hasSize || hasColor) {
    score += 5;
    gaps.push({
      field: "acp:variantOptions",
      description: `Variant options only include ${hasSize ? "size" : "color"}. ChatGPT agents need both size and color clearly labeled to answer shopper queries.`,
      severity: "medium",
      pointsLost: 5,
    });
  } else if (optionNames.size > 0) {
    score += 3;
    gaps.push({
      field: "acp:variantOptions",
      description:
        "Variant options exist but are not labeled as standard size/color. ChatGPT agents may not parse custom option names correctly.",
      severity: "medium",
      pointsLost: 7,
    });
  } else {
    gaps.push({
      field: "acp:variantOptions",
      description:
        "No variant options detected. Products without clear size/color options are harder for ChatGPT to recommend.",
      severity: "medium",
      pointsLost: 10,
    });
  }

  // Product description > 50 chars and specific (10 pts)
  const descLength = (product.description ?? "").trim().length;
  if (descLength > 50) {
    score += 10;
  } else if (descLength > 0) {
    score += 3;
    gaps.push({
      field: "acp:description",
      description: `Product description is only ${descLength} characters. ChatGPT needs at least 50 characters of specific product information to generate useful recommendations.`,
      severity: "high",
      pointsLost: 7,
    });
  } else {
    gaps.push({
      field: "acp:description",
      description:
        "No product description. ChatGPT Shopping cannot recommend a product it cannot describe to the shopper.",
      severity: "critical",
      pointsLost: 10,
    });
  }

  // At least 2 product images with alt text (5 pts)
  const images = product.media.filter((m) => m.mediaContentType === "IMAGE");
  const imagesWithAlt = images.filter(
    (m) => m.altText && m.altText.trim().length > 0,
  );
  if (images.length >= 2 && imagesWithAlt.length >= 2) {
    score += 5;
  } else if (images.length >= 2) {
    score += 3;
    gaps.push({
      field: "acp:imageAltText",
      description: `${images.length} images found but only ${imagesWithAlt.length} have alt text. Alt text helps ChatGPT describe images to shoppers.`,
      severity: "low",
      pointsLost: 2,
    });
  } else if (images.length === 1) {
    score += 1;
    gaps.push({
      field: "acp:images",
      description:
        "Only 1 product image. ChatGPT Shopping provides a better experience with at least 2 images (front + detail).",
      severity: "medium",
      pointsLost: 4,
    });
  } else {
    gaps.push({
      field: "acp:images",
      description:
        "No product images. ChatGPT Shopping will not recommend products without visual confirmation.",
      severity: "critical",
      pointsLost: 5,
    });
  }

  // ── Commerce Readiness (35 pts) ────────────────────────────────────

  // Price on all variants (10 pts)
  const variantsWithPrice = product.variants.filter(
    (v) => v.price && parseFloat(v.price) > 0,
  );
  if (
    variantsWithPrice.length === product.variants.length &&
    product.variants.length > 0
  ) {
    score += 10;
  } else if (variantsWithPrice.length > 0) {
    const partial = Math.round(
      (variantsWithPrice.length / product.variants.length) * 10,
    );
    score += partial;
    gaps.push({
      field: "acp:price",
      description: `Only ${variantsWithPrice.length}/${product.variants.length} variants have a valid price. All variants must be priced for ChatGPT to offer purchase options.`,
      severity: "critical",
      pointsLost: 10 - partial,
    });
  } else {
    gaps.push({
      field: "acp:price",
      description:
        "No variants have a price set. ChatGPT Shopping cannot initiate checkout without pricing.",
      severity: "critical",
      pointsLost: 10,
    });
  }

  // Inventory tracking enabled (10 pts)
  const hasInventoryTracking = product.variants.some(
    (v) => v.inventoryQuantity > 0 || !v.availableForSale,
  );
  if (hasInventoryTracking) {
    score += 10;
  } else {
    gaps.push({
      field: "acp:inventory",
      description:
        "Inventory tracking appears disabled or all variants show 0 stock. ChatGPT needs reliable availability signals to avoid recommending out-of-stock items.",
      severity: "high",
      pointsLost: 10,
    });
  }

  // Return policy detectable in metafields (10 pts)
  const hasReturnPolicy = product.metafields.some(
    (m) =>
      m.namespace === "returns" ||
      m.key === "return_policy" ||
      m.key === "returnPolicy",
  );
  if (hasReturnPolicy) {
    score += 10;
  } else {
    gaps.push({
      field: "acp:returnPolicy",
      description:
        "No return policy found in product metafields. Stripe-powered checkout via ChatGPT requires clear return terms for buyer protection.",
      severity: "critical",
      pointsLost: 10,
    });
  }

  // Shipping info available (5 pts)
  const hasShippingInfo = product.metafields.some(
    (m) =>
      m.key === "shipping" ||
      m.key === "shipping_details" ||
      m.key === "shippingDetails" ||
      m.namespace === "shipping",
  );
  if (hasShippingInfo) {
    score += 5;
  } else {
    gaps.push({
      field: "acp:shipping",
      description:
        "No shipping information in metafields. ChatGPT Shopping needs delivery cost and ETA to complete purchases.",
      severity: "high",
      pointsLost: 5,
    });
  }

  // ── Discovery (25 pts) ─────────────────────────────────────────────

  // SEO title set (5 pts)
  if (product.seo.title && product.seo.title.trim().length > 0) {
    score += 5;
  } else {
    gaps.push({
      field: "acp:seoTitle",
      description:
        "No SEO title set. ChatGPT uses the SEO title for product discovery and recommendation context.",
      severity: "medium",
      pointsLost: 5,
    });
  }

  // SEO description set (5 pts)
  if (product.seo.description && product.seo.description.trim().length > 0) {
    score += 5;
  } else {
    gaps.push({
      field: "acp:seoDescription",
      description:
        "No SEO description set. A concise SEO description helps ChatGPT understand product positioning and match shopper intent.",
      severity: "medium",
      pointsLost: 5,
    });
  }

  // Product categorized — productType not empty (5 pts)
  if (product.productType && product.productType.trim().length > 0) {
    score += 5;
  } else {
    gaps.push({
      field: "acp:productType",
      description:
        "No product type set. ChatGPT uses product type for category-based discovery (e.g., 'Show me hoodies').",
      severity: "medium",
      pointsLost: 5,
    });
  }

  // Tags present (5 pts)
  if (product.tags.length > 0) {
    score += 5;
  } else {
    gaps.push({
      field: "acp:tags",
      description:
        "No product tags. Tags help ChatGPT match products to natural-language queries and filter requests.",
      severity: "low",
      pointsLost: 5,
    });
  }

  // Brand/vendor set (5 pts)
  if (product.vendor && product.vendor.trim().length > 0) {
    score += 5;
  } else {
    gaps.push({
      field: "acp:vendor",
      description:
        "No brand/vendor set. ChatGPT uses brand identity for product trust signals and cross-platform matching.",
      severity: "low",
      pointsLost: 5,
    });
  }

  // ── Aggregate signals ──────────────────────────────────────────────

  // Stripe integration and product feed are shop-level signals we cannot
  // fully detect from product data alone, so we default to reasonable
  // assumptions and mark them accordingly.
  const stripeIntegrationDetected = false;
  const productFeedAccessible = product.onlineStoreUrl !== null;
  const checkoutCapable =
    variantsWithPrice.length > 0 && hasInventoryTracking;

  return {
    stripeIntegrationDetected,
    productFeedAccessible,
    checkoutCapable,
    acpScore: Math.min(100, score),
    acpGaps: gaps.sort((a, b) => b.pointsLost - a.pointsLost),
  };
}
