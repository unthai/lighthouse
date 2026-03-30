// ─── Shopify Admin Client ─────────────────────────────────────────────────

export type AdminClient = {
  graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
};

// ─── Core Product Types ────────────────────────────────────────────────────

export interface ProductVariant {
  id: string;
  sku: string | null;
  price: string;
  compareAtPrice: string | null;
  availableForSale: boolean;
  inventoryQuantity: number;
  selectedOptions: Array<{ name: string; value: string }>;
  barcode: string | null;
}

export interface ProductMetafield {
  namespace: string;
  key: string;
  value: string;
  type: string;
}

export interface ProductMedia {
  url: string;
  altText: string | null;
  mediaContentType: string;
}

export interface ShopifyProduct {
  id: string;
  title: string;
  description: string;
  descriptionHtml: string;
  tags: string[];
  vendor: string;
  productType: string;
  handle: string;
  status: string;
  seo: { title: string | null; description: string | null };
  metafields: ProductMetafield[];
  variants: ProductVariant[];
  media: ProductMedia[];
  onlineStoreUrl: string | null;
  totalInventory: number;
}

// ─── ACP Types (Agentic Commerce Protocol — OpenAI + Stripe) ─────────────

export interface AcpGap {
  field: string;
  description: string;
  severity: "critical" | "high" | "medium" | "low";
  pointsLost: number;
}

export interface AcpCheckResult {
  stripeIntegrationDetected: boolean;
  productFeedAccessible: boolean;
  checkoutCapable: boolean;
  acpScore: number;
  acpGaps: AcpGap[];
}

// ─── GTIN Types ──────────────────────────────────────────────────────────

export interface GtinReport {
  totalVariants: number;
  variantsWithGtin: number;
  variantsWithoutGtin: number;
  coveragePercent: number;
  invalidGtins: Array<{ variantId: string; barcode: string; reason: string }>;
  duplicateGtins: Array<{ barcode: string; variantIds: string[] }>;
}

// ─── Scoring Types ─────────────────────────────────────────────────────────

export interface ScoreBreakdown {
  structuredData: { score: number; max: number };
  productIdentifiers: { score: number; max: number };
  aiSemantics: { score: number; max: number };
  shipping: { score: number; max: number };
  returns: { score: number; max: number };
  ucpInfrastructure: { score: number; max: number };
}

export type GapSeverity = "critical" | "high" | "medium" | "low";
export type GapCategory =
  | "Structured Data"
  | "Product Identifiers"
  | "AI Semantics"
  | "Shipping"
  | "Returns"
  | "UCP Infrastructure";

export interface UcpGap {
  field: string;
  category: GapCategory;
  severity: GapSeverity;
  description: string;
  suggestedValue: string;
  pointsLost: number;
  graphqlMutation?: string;
}

export interface AuditResult {
  productId: string;
  productTitle: string;
  shopDomain: string;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  gaps: UcpGap[];
  topMutations: string[];
  ucpManifestFound: boolean;
  llmsTxtFound: boolean;
  geminiAnalysis?: string;
  acpScore?: number;
  acpGaps?: AcpGap[];
  analyzedAt: string;
  isMock: boolean;
}

// ─── SimGym Types ──────────────────────────────────────────────────────────

export type ScenarioDecision = "READY" | "PARTIAL" | "BLOCKED";
export type PersonaDecision = ScenarioDecision;

export interface PersonaResult {
  persona: string;
  query: string;
  decision: ScenarioDecision;
  reason: string;
  missingFields: string[];
  confidence: number;
}

export interface SimGymResult {
  productId: string;
  shopDomain: string;
  personas: PersonaResult[];
  overallReadiness: number;
  analyzedAt: string;
  isMock: boolean;
}

// ─── Audit Diff Types ─────────────────────────────────────────────────────

export interface AuditDiff {
  scoreDelta: number;
  breakdownDeltas: Record<string, number>;
  newGaps: UcpGap[];
  resolvedGaps: UcpGap[];
  unchangedGaps: UcpGap[];
  previousScore: number;
  previousDate: string;
}

// ─── Metafield Autofill Types ─────────────────────────────────────────────

export interface MetafieldSuggestion {
  field: string;           // e.g., "ucp:useCaseContext"
  namespace: string;       // e.g., "ucp"
  key: string;             // e.g., "use_case_context"
  type: string;            // e.g., "multi_line_text_field"
  suggestedValue: string;  // AI-generated content specific to this product
  graphqlMutation: string; // Ready-to-run mutation with the suggested value
  confidence: number;      // 0-1 how confident the AI is in the suggestion
}

// ─── API Response Types ────────────────────────────────────────────────────

export interface AuditApiResponse {
  success: boolean;
  audit?: AuditResult;
  simgym?: SimGymResult;
  error?: string;
}

export interface GeminiGapAnalysis {
  semanticScore: number;
  gaps: UcpGap[];
  topMutations: string[];
  analysis: string;
}
