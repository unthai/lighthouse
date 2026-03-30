/**
 * GraphQL mutation validation and server-side construction.
 *
 * SECURITY: Never execute raw client-supplied mutation strings.
 * All mutations must be constructed server-side from validated parameters.
 */

const ALLOWED_OPERATIONS = ["productUpdate", "productVariantUpdate"] as const;

const BLOCKED_KEYWORDS = [
  "delete",
  "bulkoperation",
  "appsubscription",
  "webhooksubscription",
  "scripttag",
  "metaobjectdelete",
  "publishableunpublish",
  "draftorder",
  "inventoryadjust",
  "metafielddefinition",
] as const;

export interface MutationValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Validates that a GraphQL mutation string only contains allowed operations
 * and does not include any blocked keywords. Uses case-insensitive matching.
 */
export function validateMutation(mutation: string): MutationValidationResult {
  if (typeof mutation !== "string" || mutation.trim().length === 0) {
    return { valid: false, reason: "Mutation string is required." };
  }

  const lower = mutation.toLowerCase();

  for (const keyword of BLOCKED_KEYWORDS) {
    if (lower.includes(keyword)) {
      return {
        valid: false,
        reason: `Mutation contains blocked operation: "${keyword}". Only product update mutations are allowed.`,
      };
    }
  }

  const hasAllowedOp = ALLOWED_OPERATIONS.some((op) => mutation.includes(op));
  if (!hasAllowedOp) {
    return {
      valid: false,
      reason: `Mutation must contain one of: ${ALLOWED_OPERATIONS.join(", ")}. No other operations are permitted.`,
    };
  }

  return { valid: true };
}

/**
 * Constructs a safe productUpdate mutation using GraphQL variables.
 * This is the preferred way to apply metafield changes — avoids string injection.
 */
export function buildSafeProductUpdateMutation(): string {
  return `mutation SafeProductUpdate($input: ProductInput!) {
  productUpdate(input: $input) {
    product { id title }
    userErrors { field message }
  }
}`;
}

/**
 * Builds structured variables for a product metafield update.
 * All values are passed as GraphQL variables, never interpolated into the query string.
 */
export function buildMetafieldVariables(
  productId: string,
  metafields: Array<{
    namespace: string;
    key: string;
    type: string;
    value: string;
  }>,
): { input: { id: string; metafields: Array<{ namespace: string; key: string; type: string; value: string }> } } {
  return {
    input: {
      id: productId,
      metafields: metafields.map((m) => ({
        namespace: m.namespace,
        key: m.key,
        type: m.type,
        value: m.value,
      })),
    },
  };
}

/**
 * Extracts userErrors from a Shopify GraphQL mutation response.
 */
export function extractUserErrors(
  data: Record<string, unknown>,
): Array<{ field?: string[]; message: string }> {
  const userErrors: Array<{ field?: string[]; message: string }> = [];
  for (const key of Object.keys(data)) {
    const field = data[key] as Record<string, unknown> | undefined;
    if (field?.userErrors && Array.isArray(field.userErrors)) {
      userErrors.push(...(field.userErrors as Array<{ field?: string[]; message: string }>));
    }
  }
  return userErrors;
}
