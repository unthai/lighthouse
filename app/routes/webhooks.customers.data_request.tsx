import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { logger } from "../lib/logger.server";

/**
 * Mandatory GDPR webhook: customers/data_request
 * Shopify sends this when a customer requests their data.
 * Since we only store product audit data (not customer data),
 * we acknowledge the request and log it.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, payload } = await authenticate.webhook(request);

  logger.info("GDPR data request received", {
    topic,
    shop,
    customerId: (payload as Record<string, unknown>)?.customer,
  });

  // We don't store customer PII — acknowledge and return
  return new Response("OK", { status: 200 });
};
