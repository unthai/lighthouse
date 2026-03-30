import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { logger } from "../lib/logger.server";

/**
 * Mandatory GDPR webhook: customers/redact
 * Shopify sends this when a customer's data must be deleted.
 * Since we don't store customer PII, we acknowledge and log.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, payload } = await authenticate.webhook(request);

  logger.info("GDPR customer redact received", {
    topic,
    shop,
    customerId: (payload as Record<string, unknown>)?.customer,
  });

  return new Response("OK", { status: 200 });
};
