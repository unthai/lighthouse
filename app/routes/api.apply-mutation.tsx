import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { validateProductId, safeErrorMessage } from "../lib/validation.server";
import {
  validateMutation,
  buildSafeProductUpdateMutation,
  buildMetafieldVariables,
  extractUserErrors,
} from "../lib/mutation-validator.server";
import { logger } from "../lib/logger.server";
import prisma from "../db.server";

/**
 * Apply a mutation to a Shopify product.
 *
 * Accepts either:
 * - { mutation, productId } — legacy: validates and executes a raw mutation string
 * - { productId, metafields: [{ namespace, key, type, value }] } — preferred: server-side construction
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, { status: 405 });
  }

  const { admin, session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  let body: {
    mutation?: string;
    productId?: string;
    metafields?: Array<{ namespace: string; key: string; type: string; value: string }>;
  };
  try {
    body = await request.json();
  } catch {
    return json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  let productId: string;
  try {
    productId = validateProductId(body.productId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid product ID.";
    return json({ success: false, error: message }, { status: 400 });
  }

  // Preferred path: server-side mutation construction from structured params
  if (body.metafields && Array.isArray(body.metafields) && body.metafields.length > 0) {
    return executeSafeMutation(admin, shopDomain, productId, body.metafields);
  }

  // Legacy path: validate and execute raw mutation string
  const { mutation } = body;
  if (!mutation || typeof mutation !== "string") {
    return json(
      { success: false, error: "Provide either 'metafields' array or 'mutation' string." },
      { status: 400 },
    );
  }

  const validation = validateMutation(mutation);
  if (!validation.valid) {
    logger.warn("Mutation rejected by validation", {
      shopDomain,
      productId,
      reason: validation.reason,
    });
    return json(
      { success: false, error: validation.reason },
      { status: 400 },
    );
  }

  return executeLegacyMutation(admin, shopDomain, productId, mutation);
};

async function executeSafeMutation(
  admin: { graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response> },
  shopDomain: string,
  productId: string,
  metafields: Array<{ namespace: string; key: string; type: string; value: string }>,
) {
  try {
    logger.info("Executing safe mutation", { shopDomain, productId, fieldCount: metafields.length });

    const query = buildSafeProductUpdateMutation();
    const variables = buildMetafieldVariables(productId, metafields);
    const response = await admin.graphql(query, { variables });
    const result = await response.json();

    const data = result.data ?? {};
    const userErrors = extractUserErrors(data);
    const success = userErrors.length === 0;

    await prisma.mutationLog.create({
      data: {
        shopDomain,
        productId,
        mutationText: `[safe] productUpdate: ${metafields.map((m) => `${m.namespace}.${m.key}`).join(", ")}`,
        success,
        userErrors: userErrors.length > 0 ? JSON.stringify(userErrors) : null,
      },
    });

    if (!success) {
      logger.warn("Safe mutation completed with userErrors", { shopDomain, productId, userErrors: JSON.stringify(userErrors) });
    } else {
      logger.info("Safe mutation applied successfully", { shopDomain, productId });
    }

    return json({ success, userErrors });
  } catch (err) {
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(err, correlationId);

    await prisma.mutationLog.create({
      data: {
        shopDomain,
        productId,
        mutationText: `[safe] productUpdate failed`,
        success: false,
        userErrors: JSON.stringify([{ message: userMessage }]),
      },
    });

    return json(
      { success: false, error: userMessage, correlationId },
      { status: 500 },
    );
  }
}

async function executeLegacyMutation(
  admin: { graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response> },
  shopDomain: string,
  productId: string,
  mutation: string,
) {
  try {
    logger.info("Executing legacy mutation", { shopDomain, productId });

    const response = await admin.graphql(mutation);
    const result = await response.json();

    const data = result.data ?? {};
    const userErrors = extractUserErrors(data);
    const success = userErrors.length === 0;

    await prisma.mutationLog.create({
      data: {
        shopDomain,
        productId,
        mutationText: mutation,
        success,
        userErrors: userErrors.length > 0 ? JSON.stringify(userErrors) : null,
      },
    });

    if (!success) {
      logger.warn("Mutation completed with userErrors", { shopDomain, productId, userErrors: JSON.stringify(userErrors) });
    } else {
      logger.info("Mutation applied successfully", { shopDomain, productId });
    }

    return json({ success, userErrors });
  } catch (err) {
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(err, correlationId);

    await prisma.mutationLog.create({
      data: {
        shopDomain,
        productId,
        mutationText: mutation,
        success: false,
        userErrors: JSON.stringify([{ message: userMessage }]),
      },
    });

    return json(
      { success: false, error: userMessage, correlationId },
      { status: 500 },
    );
  }
}
