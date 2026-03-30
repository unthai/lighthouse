import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { validateMutation, extractUserErrors } from "../lib/mutation-validator.server";
import { logger } from "../lib/logger.server";
import { safeErrorMessage } from "../lib/validation.server";

const DELAY_BETWEEN_MUTATIONS_MS = 500;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, { status: 405 });
  }

  const { admin, session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  let body: { shopDomain?: string; productIds?: string[] };
  try {
    body = await request.json();
  } catch {
    return json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  try {
    // Determine which products to fix
    let whereClause: { shopDomain: string; productId?: { in: string[] } };

    if (body.productIds && Array.isArray(body.productIds) && body.productIds.length > 0) {
      whereClause = {
        shopDomain,
        productId: { in: body.productIds },
      };
    } else {
      // Fix all audited products for this shop
      whereClause = { shopDomain };
    }

    // Load all AuditResults for the target products
    const audits = await prisma.auditResult.findMany({
      where: whereClause,
      select: {
        productId: true,
        productTitle: true,
        topMutationsJson: true,
      },
    });

    if (audits.length === 0) {
      return json(
        { success: false, error: "No audit results found for the specified products." },
        { status: 404 },
      );
    }

    let applied = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const audit of audits) {
      // Parse the topMutationsJson
      let mutations: string[];
      try {
        const parsed = JSON.parse(audit.topMutationsJson);
        if (Array.isArray(parsed)) {
          mutations = parsed.filter((m): m is string => typeof m === "string");
        } else {
          continue;
        }
      } catch {
        logger.warn("Failed to parse topMutationsJson", {
          productId: audit.productId,
        });
        continue;
      }

      for (const mutation of mutations) {
        // Validate the mutation — only allow productUpdate / productVariantUpdate
        const validation = validateMutation(mutation);
        if (!validation.valid) {
          logger.info("Skipping invalid mutation in batch fix", {
            productId: audit.productId,
            reason: validation.reason,
          });
          continue;
        }

        // Execute the mutation
        try {
          const response = await admin.graphql(mutation);
          const result = await response.json();

          // Extract userErrors
          const data = result.data ?? {};
          const userErrors = extractUserErrors(data);

          const success = userErrors.length === 0;

          // Log to MutationLog
          await prisma.mutationLog.create({
            data: {
              shopDomain,
              productId: audit.productId,
              mutationText: mutation,
              success,
              userErrors:
                userErrors.length > 0 ? JSON.stringify(userErrors) : null,
            },
          });

          if (success) {
            applied++;
          } else {
            failed++;
            const errMsg = `${audit.productTitle || audit.productId}: ${userErrors.map((e) => e.message).join(", ")}`;
            errors.push(errMsg);
            logger.warn("Batch fix mutation had userErrors", {
              productId: audit.productId,
              userErrors: JSON.stringify(userErrors),
            });
          }
        } catch (err) {
          failed++;
          const message =
            err instanceof Error ? err.message : "Mutation execution failed.";
          errors.push(
            `${audit.productTitle || audit.productId}: ${message}`,
          );

          // Log the failed attempt
          await prisma.mutationLog.create({
            data: {
              shopDomain,
              productId: audit.productId,
              mutationText: mutation,
              success: false,
              userErrors: JSON.stringify([{ message }]),
            },
          });

          logger.error("Batch fix mutation failed", {
            productId: audit.productId,
            error: message,
          });
        }

        // Delay between mutations to avoid rate limits
        await sleep(DELAY_BETWEEN_MUTATIONS_MS);
      }
    }

    return json({ success: true, applied, failed, errors });
  } catch (error) {
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(error, correlationId);
    return json(
      { success: false, error: userMessage, correlationId },
      { status: 500 },
    );
  }
};
