import type { ShopifyProduct, ScoreBreakdown, UcpGap, GapSeverity, GapCategory } from "./types";

function gap(
  field: string,
  category: GapCategory,
  severity: GapSeverity,
  description: string,
  suggestedValue: string,
  pointsLost: number,
  graphqlMutation?: string
): UcpGap {
  return { field, category, severity, description, suggestedValue, pointsLost, graphqlMutation };
}

export function scoreProductDeterministically(
  product: ShopifyProduct,
  ucpManifestFound: boolean,
  llmsTxtFound: boolean
): {
  breakdown: ScoreBreakdown;
  deterministicGaps: UcpGap[];
  deterministicScore: number;
  topMutations: string[];
} {
  const deterministicGaps: UcpGap[] = [];
  const pid = product.id;

  // ── Structured Data (max 25) ──────────────────────────────────────
  let structuredScore = 0;

  if (product.variants.length > 1) structuredScore += 5;

  const variantDimensions = new Set<string>();
  product.variants.forEach((v) => v.selectedOptions.forEach((o) => variantDimensions.add(o.name)));
  if (variantDimensions.size > 0) {
    structuredScore += 5;
  } else {
    deterministicGaps.push(gap("schema:variesBy", "Structured Data", "medium",
      "No variant dimensions detected. ProductGroup.variesBy cannot be populated.",
      "Add size/color variants to the product.", 5));
  }

  if (product.handle) structuredScore += 5;

  deterministicGaps.push(gap("schema:aggregateRating", "Structured Data", "medium",
    "No aggregateRating in structured data. AI agents trust and prioritize rated products.",
    "Enable product reviews and ensure they appear in JSON-LD structured data.", 5));

  if (product.vendor && product.vendor !== "") {
    structuredScore += 5;
  } else {
    deterministicGaps.push(gap("schema:brand", "Structured Data", "low",
      "No brand/vendor set. Required for cross-platform product matching.",
      "Set the product vendor to your brand name in Shopify admin.", 5));
  }

  // ── Product Identifiers (max 15) ──────────────────────────────────
  let identifierScore = 0;

  const variantsWithGtin = product.variants.filter((v) => v.barcode && v.barcode.length > 0);
  if (variantsWithGtin.length === product.variants.length && product.variants.length > 0) {
    identifierScore += 10;
  } else if (variantsWithGtin.length > 0) {
    identifierScore += 5;
    deterministicGaps.push(gap("schema:gtin14", "Product Identifiers", "critical",
      `Only ${variantsWithGtin.length}/${product.variants.length} variants have GTIN barcodes.`,
      "Add GTIN-13 or GTIN-14 barcodes to all variants.", 5));
  } else {
    deterministicGaps.push(gap("schema:gtin14", "Product Identifiers", "critical",
      "No GTIN/barcode on any variant. AI agents cannot match this product across Google Shopping.",
      "Add GTIN-13 or GTIN-14 barcodes to all variants via Shopify admin → Products → Variants.", 10));
  }

  const variantsWithSku = product.variants.filter((v) => v.sku && v.sku.length > 0);
  if (variantsWithSku.length === product.variants.length && product.variants.length > 0) {
    identifierScore += 5;
  } else {
    deterministicGaps.push(gap("schema:sku", "Product Identifiers", "medium",
      `Only ${variantsWithSku.length}/${product.variants.length} variants have SKUs.`,
      "Add unique SKUs to all variants (e.g., PRODUCT-COLOR-SIZE format).", 5));
  }

  // ── Shipping (max 15) ─────────────────────────────────────────────
  let shippingScore = 0;

  const hasPriceExpiry = product.metafields.some(
    (m) => m.key === "price_valid_until" || m.key === "priceValidUntil"
  );
  if (hasPriceExpiry) {
    shippingScore += 3;
  } else {
    deterministicGaps.push(gap("schema:priceValidUntil", "Shipping", "medium",
      "No priceValidUntil on Offer. AI agents may treat prices as potentially stale.",
      "Add priceValidUntil to your JSON-LD Offer (e.g., '2026-12-31').", 3));
  }

  deterministicGaps.push(gap("schema:shippingDetails", "Shipping", "critical",
    "Cannot verify OfferShippingDetails. AI agents WILL NOT complete purchases without shipping cost and ETA.",
    "Declare shipping details via Shopify Markets or add OfferShippingDetails to product JSON-LD.", 8));

  // ── Returns (max 10) ──────────────────────────────────────────────
  let returnsScore = 0;

  const hasReturnPolicy = product.metafields.some(
    (m) => m.namespace === "returns" || m.key === "return_policy"
  );
  if (!hasReturnPolicy) {
    deterministicGaps.push(gap("schema:hasMerchantReturnPolicy", "Returns", "critical",
      "No return policy found. AI agents refuse to complete transactions without a declared return window.",
      "Add a return policy via Shopify admin → Settings → Policies.", 6));
    deterministicGaps.push(gap("schema:returnMethod", "Returns", "medium",
      "No return method specified.",
      "Add returnMethod: ReturnByMail to your MerchantReturnPolicy structured data.", 4));
  } else {
    returnsScore = 10;
  }

  // ── UCP Infrastructure (max 5) ────────────────────────────────────
  let ucpInfraScore = 0;

  if (ucpManifestFound) {
    ucpInfraScore += 3;
  } else {
    deterministicGaps.push(gap("/.well-known/ucp", "UCP Infrastructure", "high",
      "No UCP capability manifest. AI agents cannot discover checkout capabilities — store is browse-only.",
      "Publish a UCP manifest at /.well-known/ucp. See docs/ucp_standard.md for the template.", 3));
  }

  if (llmsTxtFound) {
    ucpInfraScore += 2;
  } else {
    deterministicGaps.push(gap("/llms.txt", "UCP Infrastructure", "low",
      "No /llms.txt at store root. Helps AI agents understand your store's context and policies.",
      "Create /llms.txt at your store root. See docs/llms_txt_standard.md for the template.", 2));
  }

  // ── AI Semantic Context (max 30 — deterministic portion) ──────
  let aiSemanticsScore = 0;
  const ucpFields = [
    { key: "use_case_context", field: "ucp:useCaseContext", points: 10, severity: "critical" as GapSeverity,
      desc: "No use-case context. AI agents cannot answer queries like 'Find me a hoodie for camping' without knowing when/where this product is appropriate.",
      suggestion: "Add a description of when, where, and how to use this product." },
    { key: "care_instructions", field: "ucp:careInstructions", points: 8, severity: "high" as GapSeverity,
      desc: "No care instructions. Agents cannot answer 'Is this machine washable?' or 'Can I tumble dry this?'",
      suggestion: "Add washing, drying, and maintenance instructions." },
    { key: "fit_guidance", field: "ucp:fitGuidance", points: 7, severity: "high" as GapSeverity,
      desc: "No fit or sizing guidance. Gift buyers and uncertain shoppers cannot proceed confidently.",
      suggestion: "Add fit type (regular, slim, oversized), sizing advice, and measurement notes." },
    { key: "temperature_range", field: "ucp:temperatureRange", points: 5, severity: "medium" as GapSeverity,
      desc: "No temperature range. Agents cannot handle seasonal or location-based queries.",
      suggestion: "Add the temperature range this product is suitable for (e.g., '5°C to 18°C')." },
  ];

  for (const ucpField of ucpFields) {
    const hasField = product.metafields.some(
      (m) => m.namespace === "ucp" && m.key === ucpField.key
    );
    if (hasField) {
      aiSemanticsScore += ucpField.points;
    } else {
      const metafieldType = ucpField.key === "temperature_range" ? "single_line_text_field" : "multi_line_text_field";
      const mutation = `mutation {
  productUpdate(input: {
    id: "${pid}",
    metafields: [{
      namespace: "ucp",
      key: "${ucpField.key}",
      value: "YOUR_VALUE_HERE",
      type: "${metafieldType}"
    }]
  }) {
    product { id }
    userErrors { field message }
  }
}`;
      deterministicGaps.push(gap(ucpField.field, "AI Semantics", ucpField.severity,
        ucpField.desc, ucpField.suggestion, ucpField.points, mutation));
    }
  }

  const deterministicScore =
    structuredScore + identifierScore + shippingScore + returnsScore + ucpInfraScore + aiSemanticsScore;

  // Build topMutations from gaps that have graphqlMutation
  const topMutations = deterministicGaps
    .filter((g) => g.graphqlMutation)
    .sort((a, b) => b.pointsLost - a.pointsLost)
    .slice(0, 5)
    .map((g) => `# Fix: ${g.field} (-${g.pointsLost}pts)\n${g.graphqlMutation}`);

  return {
    breakdown: {
      structuredData: { score: structuredScore, max: 25 },
      productIdentifiers: { score: identifierScore, max: 15 },
      aiSemantics: { score: aiSemanticsScore, max: 30 },
      shipping: { score: shippingScore, max: 15 },
      returns: { score: returnsScore, max: 10 },
      ucpInfrastructure: { score: ucpInfraScore, max: 5 },
    },
    deterministicGaps,
    deterministicScore,
    topMutations,
  };
}
