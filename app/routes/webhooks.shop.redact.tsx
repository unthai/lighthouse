import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { logger } from "../lib/logger.server";

/**
 * Mandatory GDPR webhook: shop/redact
 * Shopify sends this 48 hours after a merchant uninstalls.
 * We must delete all data associated with the shop.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop } = await authenticate.webhook(request);

  logger.info("GDPR shop redact received — deleting all shop data", {
    topic,
    shop,
  });

  // Delete all data for this shop
  await Promise.all([
    prisma.auditResult.deleteMany({ where: { shopDomain: shop } }),
    prisma.simGymResult.deleteMany({ where: { shopDomain: shop } }),
    prisma.batchAudit.deleteMany({ where: { shopDomain: shop } }),
    prisma.mutationLog.deleteMany({ where: { shopDomain: shop } }),
    prisma.session.deleteMany({ where: { shop } }),
  ]);

  logger.info("Shop data deleted successfully", { shop });

  return new Response("OK", { status: 200 });
};
