import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { logger } from "../lib/logger.server";
import prisma from "../db.server";

/**
 * Webhook handler for PRODUCTS_CREATE and PRODUCTS_UPDATE topics.
 *
 * Includes loop prevention: if our app recently applied a mutation to
 * this product (within the last 60 seconds), the webhook is acknowledged
 * but no further action is taken. This prevents
 * webhook -> audit -> mutation -> webhook infinite loops.
 */

const MUTATION_LOOP_WINDOW_MS = 60_000; // 60 seconds
const RECENT_AUDIT_WINDOW_MS = 3_600_000; // 1 hour

export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, payload } = await authenticate.webhook(request);

  logger.info("Webhook received", { topic, shop });

  if (topic !== "PRODUCTS_CREATE" && topic !== "PRODUCTS_UPDATE") {
    logger.warn("Unhandled webhook topic", { topic, shop });
    return new Response("OK", { status: 200 });
  }

  // Extract the product GID from the webhook payload
  const productGid: string | undefined =
    (payload as Record<string, unknown>)?.admin_graphql_api_id as
      | string
      | undefined;

  if (!productGid) {
    logger.warn("Webhook payload missing admin_graphql_api_id", {
      topic,
      shop,
    });
    return new Response("OK", { status: 200 });
  }

  // Loop prevention: check if our app applied a mutation to this product recently
  const recentMutation = await prisma.mutationLog.findFirst({
    where: {
      shopDomain: shop,
      productId: productGid,
      createdAt: {
        gte: new Date(Date.now() - MUTATION_LOOP_WINDOW_MS),
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentMutation) {
    logger.info("Skipping webhook — recent mutation from our app (loop prevention)", {
      topic,
      shop,
      productId: productGid,
      mutationLogId: recentMutation.id,
    });
    return new Response("OK", { status: 200 });
  }

  // Rate limit: check if there's already a recent audit for this product
  const recentAudit = await prisma.auditResult.findFirst({
    where: {
      shopDomain: shop,
      productId: productGid,
      createdAt: {
        gte: new Date(Date.now() - RECENT_AUDIT_WINDOW_MS),
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentAudit) {
    logger.info("Skipping webhook — recent audit exists (rate limit)", {
      topic,
      shop,
      productId: productGid,
      auditId: recentAudit.id,
    });
    return new Response("OK", { status: 200 });
  }

  // TODO: Queue an auto-audit for this product.
  // Webhook handlers authenticate via HMAC (authenticate.webhook) which does
  // not provide an admin GraphQL client. Running the full audit pipeline
  // requires an authenticated admin session (from authenticate.admin). To
  // implement auto-audits, we need to either:
  //   1. Look up a valid offline session token for this shop and construct
  //      an admin client manually, or
  //   2. Enqueue the product ID into a job queue (e.g., BullMQ / Redis)
  //      that a background worker with proper admin credentials can process.
  // For now, we log the intent so we can measure webhook volume.
  logger.info("Auto-audit eligible — would queue audit for product", {
    topic,
    shop,
    productId: productGid,
  });

  return new Response("OK", { status: 200 });
};
