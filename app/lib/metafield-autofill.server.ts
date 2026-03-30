import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { wrapProductData } from "./prompt-safety.server";
import { buildSafeProductUpdateMutation, buildMetafieldVariables } from "./mutation-validator.server";
import { logger } from "./logger.server";
import type { ShopifyProduct, UcpGap, MetafieldSuggestion } from "./types";

/**
 * UCP metafield definitions: field label -> { namespace, key, metafield type }
 */
const UCP_FIELD_MAP: Record<string, { namespace: string; key: string; type: string }> = {
  "ucp:useCaseContext": { namespace: "ucp", key: "use_case_context", type: "multi_line_text_field" },
  "ucp:careInstructions": { namespace: "ucp", key: "care_instructions", type: "multi_line_text_field" },
  "ucp:fitGuidance": { namespace: "ucp", key: "fit_guidance", type: "multi_line_text_field" },
  "ucp:temperatureRange": { namespace: "ucp", key: "temperature_range", type: "single_line_text_field" },
  "ucp:sustainability": { namespace: "ucp", key: "sustainability", type: "multi_line_text_field" },
};

const AUTOFILL_RESPONSE_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    suggestions: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          field: { type: SchemaType.STRING, description: "The UCP field name, e.g. ucp:useCaseContext" },
          suggestedValue: { type: SchemaType.STRING, description: "AI-generated content specific to this product" },
          confidence: { type: SchemaType.NUMBER, description: "Confidence score from 0.0 to 1.0" },
        },
        required: ["field", "suggestedValue", "confidence"],
      },
    },
  },
  required: ["suggestions"],
};

/**
 * Builds a safe GraphQL mutation description for display purposes.
 * Actual execution should use buildSafeProductUpdateMutation() + buildMetafieldVariables()
 * from mutation-validator.server.ts with proper GraphQL variable binding.
 */
function buildMutationDescription(
  productId: string,
  namespace: string,
  key: string,
  metafieldType: string,
  value: string,
): string {
  const query = buildSafeProductUpdateMutation();
  const variables = buildMetafieldVariables(productId, [
    { namespace, key, type: metafieldType, value },
  ]);
  return JSON.stringify({ query, variables }, null, 2);
}

/**
 * Uses Gemini to generate product-specific UCP metafield content.
 *
 * Filters the provided gaps to only UCP metafield gaps, sends a single
 * Gemini request for all missing fields, and returns structured suggestions
 * with pre-built GraphQL mutations.
 *
 * Returns an empty array if:
 * - GEMINI_API_KEY is not set
 * - No UCP metafield gaps are found
 * - Gemini call fails (logs warning, does not throw)
 */
export async function generateMetafieldSuggestions(
  product: ShopifyProduct,
  gaps: UcpGap[],
): Promise<MetafieldSuggestion[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    logger.info("Metafield autofill skipped: GEMINI_API_KEY not set");
    return [];
  }

  // Filter to only UCP metafield gaps
  const ucpGaps = gaps.filter((g) => g.field in UCP_FIELD_MAP);
  if (ucpGaps.length === 0) {
    logger.info("Metafield autofill skipped: no UCP metafield gaps found");
    return [];
  }

  const missingFieldsList = ucpGaps
    .map((g) => `- ${g.field}: ${g.description}`)
    .join("\n");

  const productSummary = {
    title: product.title,
    description: product.description,
    tags: product.tags,
    vendor: product.vendor,
    productType: product.productType,
    metafields: product.metafields,
    variants: product.variants.map((v) => ({
      sku: v.sku,
      price: v.price,
      available: v.availableForSale,
      options: v.selectedOptions,
    })),
  };

  const prompt = `You are a product data specialist for e-commerce. Based on the product data below, generate specific UCP (Universal Commerce Protocol) metafield values.

For each missing field, write content that is:
- Specific to THIS product (not generic template text)
- Factual based only on available product data (do not invent features)
- Concise but complete
- Written in a professional tone suitable for an online store

Fields to generate:
${missingFieldsList}

Field guidelines:
- ucp:useCaseContext: Describe when, where, and what occasions to use/wear this product. 2-4 sentences.
- ucp:careInstructions: Specific washing, drying, and maintenance instructions. 2-3 sentences.
- ucp:fitGuidance: Sizing advice, cut style, and fit notes. 2-3 sentences.
- ucp:temperatureRange: Climate/temperature suitability in a brief format, e.g. "Suitable for 15-25°C (59-77°F). Best for mild to warm weather."
- ucp:sustainability: Any sustainability, eco-friendly, or certification information. 1-3 sentences. Only include if inferable from the product data.

Set confidence to:
- 0.9+ if the product data directly supports the suggestion
- 0.6-0.8 if the suggestion is a reasonable inference
- 0.3-0.5 if the suggestion is speculative based on limited data

${wrapProductData(productSummary)}`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-pro",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: AUTOFILL_RESPONSE_SCHEMA,
      },
    });

    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text()) as {
      suggestions: Array<{
        field: string;
        suggestedValue: string;
        confidence: number;
      }>;
    };

    const suggestions: MetafieldSuggestion[] = [];

    for (const s of parsed.suggestions) {
      const fieldDef = UCP_FIELD_MAP[s.field];
      if (!fieldDef) {
        logger.warn("Gemini returned unknown UCP field, skipping", { field: s.field });
        continue;
      }

      suggestions.push({
        field: s.field,
        namespace: fieldDef.namespace,
        key: fieldDef.key,
        type: fieldDef.type,
        suggestedValue: s.suggestedValue,
        graphqlMutation: buildMutationDescription(
          product.id,
          fieldDef.namespace,
          fieldDef.key,
          fieldDef.type,
          s.suggestedValue,
        ),
        confidence: Math.min(1, Math.max(0, s.confidence)),
      });
    }

    logger.info("Metafield autofill generated suggestions", {
      productId: product.id,
      count: suggestions.length,
    });

    return suggestions;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.warn("Metafield autofill Gemini call failed", {
      productId: product.id,
      error: message,
    });
    return [];
  }
}
