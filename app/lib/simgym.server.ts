import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { wrapProductData } from "./prompt-safety.server";
import type { ShopifyProduct, PersonaResult, SimGymResult, ScenarioDecision } from "./types";

/**
 * 4 Universal AI Agent Purchase Scenarios
 * These apply to ANY e-commerce product — cards, electronics, apparel, food, services.
 */
const SCENARIOS = [
  {
    name: "Discovery",
    query: "Can an AI agent find and identify this product?",
    checks: [
      "Product title is descriptive and specific (not generic)",
      "GTIN/barcode exists for cross-platform matching",
      "Product category/type is set",
      "At least one product image with alt text",
      "Brand/vendor is declared",
      "SKU exists for inventory tracking",
      "Tags or keywords help with search matching",
    ],
    critical: ["GTIN/barcode", "descriptive title", "product category"],
  },
  {
    name: "Recommendation",
    query: "Can an AI agent confidently recommend this product?",
    checks: [
      "Description is detailed enough to match a specific query",
      "Key product attributes are structured (not buried in prose)",
      "Variant options are clearly labeled (size, color, etc.)",
      "Images show the actual product clearly",
      "Reviews/ratings are available",
      "Comparison-relevant specs exist (dimensions, weight, material, etc.)",
    ],
    critical: ["detailed description", "structured attributes", "clear variants"],
  },
  {
    name: "Transaction",
    query: "Can an AI agent complete the purchase?",
    checks: [
      "Price is set on all variants",
      "Inventory/availability status is accurate",
      "Shipping details are declared (cost, delivery time, regions)",
      "Checkout is possible (UCP manifest or Shopify checkout)",
      "Price validity/expiration is set",
      "Payment methods are discoverable",
    ],
    critical: ["shipping details", "availability status", "checkout capability"],
  },
  {
    name: "Post-Purchase",
    query: "Can an AI agent handle returns, support, and follow-up?",
    checks: [
      "Return policy is declared (window, method, conditions)",
      "Return method is specified (mail, in-store, etc.)",
      "Customer support contact is discoverable",
      "Exchange/refund process is clear",
    ],
    critical: ["return policy", "return method"],
  },
];

const SCENARIO_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    decision: { type: SchemaType.STRING, description: "READY, PARTIAL, or BLOCKED" },
    reason: { type: SchemaType.STRING, description: "2-3 sentence explanation of the assessment" },
    missingFields: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING }, description: "List of specific missing data fields" },
    confidence: { type: SchemaType.NUMBER, description: "0.0 to 1.0 — how confident the agent is in completing this scenario" },
  },
  required: ["decision", "reason", "missingFields", "confidence"],
};

export async function runSimGym(
  product: ShopifyProduct,
  shopDomain: string,
  options?: { useFlash?: boolean }
): Promise<SimGymResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const modelName = options?.useFlash ? "gemini-2.0-flash" : "gemini-2.5-pro";
  const genAI = new GoogleGenerativeAI(apiKey);  // TODO: extract to shared module
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: { responseMimeType: "application/json", responseSchema: SCENARIO_SCHEMA },
  });

  const productContext = {
    title: product.title,
    description: product.description,
    tags: product.tags,
    vendor: product.vendor,
    productType: product.productType,
    metafields: product.metafields,
    variants: product.variants.map((v) => ({
      options: v.selectedOptions,
      price: v.price,
      available: v.availableForSale,
      sku: v.sku,
      barcode: v.barcode,
    })),
    mediaCount: product.media.length,
    hasAltText: product.media.some((m) => m.altText && m.altText.length > 0),
  };

  const settledResults = await Promise.allSettled(
    SCENARIOS.map(async (scenario): Promise<PersonaResult> => {
      const prompt = `You are an AI shopping agent evaluating whether you have enough product data to complete a specific task.

Scenario: ${scenario.name}
Task: "${scenario.query}"

What you need to check:
${scenario.checks.map((c, i) => `${i + 1}. ${c}`).join("\n")}

Critical requirements (BLOCKED if missing): ${scenario.critical.join(", ")}

Product data:
${wrapProductData(productContext)}

Based ONLY on the product data provided (not general knowledge), assess:
- READY: All critical data is present, agent can proceed confidently
- PARTIAL: Some data is missing but agent can proceed with caveats or follow-up questions
- BLOCKED: Critical data is missing, agent cannot complete this task

Be strict and practical. Evaluate what a real AI shopping agent would need to serve a customer.`;

      const result = await model.generateContent(prompt);
      const parsed = JSON.parse(result.response.text()) as {
        decision: string;
        reason: string;
        missingFields: string[];
        confidence: number;
      };

      return {
        persona: scenario.name,
        query: scenario.query,
        decision: parsed.decision as ScenarioDecision,
        reason: parsed.reason,
        missingFields: parsed.missingFields,
        confidence: Math.min(1, Math.max(0, parsed.confidence)),
      };
    })
  );

  const scenarioResults: PersonaResult[] = settledResults.map((result, index) => {
    if (result.status === "fulfilled") return result.value;
    return {
      persona: SCENARIOS[index].name,
      query: SCENARIOS[index].query,
      decision: "BLOCKED" as ScenarioDecision,
      reason: "Analysis failed due to a temporary error. Please retry.",
      missingFields: ["analysis_error"],
      confidence: 0,
    };
  });

  const readyCount = scenarioResults.filter((r) => r.decision === "READY").length;
  const partialCount = scenarioResults.filter((r) => r.decision === "PARTIAL").length;
  const overallReadiness = Math.round(
    ((readyCount * 100 + partialCount * 50) / (SCENARIOS.length * 100)) * 100
  );

  return {
    productId: product.id,
    shopDomain,
    personas: scenarioResults,
    overallReadiness,
    analyzedAt: new Date().toISOString(),
    isMock: false,
  };
}
