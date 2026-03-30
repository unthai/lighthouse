import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { validateImageUrl } from "./url-allowlist.server";
import { wrapProductData, validateMutationOutput } from "./prompt-safety.server";
import { readFileSync } from "fs";
import { join } from "path";
import type { ShopifyProduct, GeminiGapAnalysis, UcpGap, GapCategory, GapSeverity } from "./types";

let _cachedUcpStandard: string | null = null;

function getUcpStandard(): string {
  if (_cachedUcpStandard) return _cachedUcpStandard;
  try {
    _cachedUcpStandard = readFileSync(join(process.cwd(), "docs/ucp_standard.md"), "utf-8");
  } catch {
    _cachedUcpStandard = "UCP 2026-01-11: Products need GTIN, SKU, shippingDetails, returnPolicy, and UCP semantic metafields (useCaseContext, careInstructions, fitGuidance, temperatureRange).";
  }
  return _cachedUcpStandard;
}

function getGenAI(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");
  return new GoogleGenerativeAI(apiKey);
}

const AUDIT_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    semanticScore: { type: SchemaType.NUMBER, description: "Score 0-30 for semantic AI readability" },
    gaps: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          field: { type: SchemaType.STRING },
          category: { type: SchemaType.STRING },
          severity: { type: SchemaType.STRING },
          description: { type: SchemaType.STRING },
          suggestedValue: { type: SchemaType.STRING },
          pointsLost: { type: SchemaType.NUMBER },
          graphqlMutation: { type: SchemaType.STRING },
        },
        required: ["field", "category", "severity", "description", "suggestedValue", "pointsLost"],
      },
    },
    topMutations: {
      type: SchemaType.ARRAY,
      items: { type: SchemaType.STRING },
      description: "Top 5 GraphQL mutations to fix critical gaps",
    },
    analysis: { type: SchemaType.STRING, description: "2-3 sentence summary" },
  },
  required: ["semanticScore", "gaps", "topMutations", "analysis"],
};

export async function analyzeProductWithGemini(
  product: ShopifyProduct,
  deterministicGaps: UcpGap[],
  options?: { useFlash?: boolean }
): Promise<GeminiGapAnalysis> {
  const modelName = options?.useFlash ? "gemini-2.0-flash" : "gemini-2.5-pro";
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: AUDIT_RESPONSE_SCHEMA,
    },
  });

  const ucpStandard = getUcpStandard();
  const alreadyFoundFields = deterministicGaps.map((g) => g.field).join(", ");

  const productSummary = {
    title: product.title,
    description: product.description,
    tags: product.tags,
    vendor: product.vendor,
    productType: product.productType,
    metafields: product.metafields,
    variants: product.variants.map((v) => ({
      sku: v.sku,
      barcode: v.barcode,
      price: v.price,
      available: v.availableForSale,
      options: v.selectedOptions,
    })),
    imageCount: product.media.length,
    imageAltTexts: product.media.map((m) => m.altText),
    seo: product.seo,
  };

  const prompt = `You are a UCP (Universal Commerce Protocol) compliance auditor for clothing/apparel.

## UCP Standard Reference
${ucpStandard}

## Product Data
${wrapProductData(productSummary)}

## Already-Identified Gaps (do not duplicate these)
${alreadyFoundFields}

## Your Task
Analyze for SEMANTIC gaps only — focus on:
1. ucp:useCaseContext — when/where/occasions to wear this
2. ucp:careInstructions — washing, drying, maintenance
3. ucp:fitGuidance — sizing, cut, fit notes
4. ucp:temperatureRange — climate suitability
5. Image alt text quality for AI vision
6. Description specificity for confident AI recommendations
7. Material composition specificity
8. Sustainability/certification data

Score semantic quality 0-30. Return structured gaps with specific GraphQL mutation fixes.`;

  type ImagePart = { inlineData: { mimeType: string; data: string } };
  const parts: Array<{ text: string } | ImagePart> = [{ text: prompt }];

  for (const media of product.media.slice(0, 2)) {
    if (!validateImageUrl(media.url)) continue;
    try {
      const imageResponse = await fetch(media.url, { signal: AbortSignal.timeout(8000), redirect: "error" });
      if (imageResponse.ok) {
        const buffer = await imageResponse.arrayBuffer();
        const base64 = Buffer.from(buffer).toString("base64");
        const mimeType = imageResponse.headers.get("content-type") || "image/jpeg";
        parts.push({ inlineData: { mimeType, data: base64 } });
      }
    } catch {
      // skip failed images
    }
  }

  if (parts.length > 1) {
    parts.push({ text: "\nAlso evaluate the product images: quality, clarity, alt text usefulness for AI agents." });
  }

  const result = await model.generateContent(parts);
  const parsed = JSON.parse(result.response.text()) as {
    semanticScore: number;
    gaps: Array<{
      field: string; category: string; severity: string;
      description: string; suggestedValue: string;
      pointsLost: number; graphqlMutation?: string;
    }>;
    topMutations: string[];
    analysis: string;
  };

  return {
    semanticScore: Math.min(30, Math.max(0, parsed.semanticScore)),
    gaps: parsed.gaps.map((g) => ({
      field: g.field,
      category: g.category as GapCategory,
      severity: g.severity as GapSeverity,
      description: g.description,
      suggestedValue: g.suggestedValue,
      pointsLost: g.pointsLost,
      graphqlMutation: g.graphqlMutation,
    })),
    topMutations: validateMutationOutput(parsed.topMutations).slice(0, 5),
    analysis: parsed.analysis,
  };
}
