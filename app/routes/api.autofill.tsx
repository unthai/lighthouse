import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { validateProductId, safeErrorMessage } from "../lib/validation.server";
import { fetchProductForAudit } from "../lib/shopify-graphql.server";
import { generateMetafieldSuggestions } from "../lib/metafield-autofill.server";
import { logger } from "../lib/logger.server";
import prisma from "../db.server";
import type { UcpGap } from "../lib/types";

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, { status: 405 });
  }

  const { admin, session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  let body: { productId?: string };
  try {
    body = await request.json();
  } catch {
    return json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  // Validate productId
  let productId: string;
  try {
    productId = validateProductId(body.productId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid product ID.";
    return json({ success: false, error: message }, { status: 400 });
  }

  // Check mock mode — return empty suggestions with a message
  const isMockMode = !process.env.GEMINI_API_KEY || process.env.MOCK_MODE === "true";
  if (isMockMode) {
    return json({
      success: true,
      suggestions: [],
      message: "Autofill unavailable in mock mode. Add GEMINI_API_KEY to enable AI suggestions.",
    });
  }

  try {
    // Fetch product from Shopify
    const product = await fetchProductForAudit(admin, productId);
    if (!product) {
      return json(
        { success: false, error: "Product not found." },
        { status: 404 },
      );
    }

    // Load the latest audit from DB to get current gaps
    let gaps: UcpGap[] = [];
    try {
      const latestAudit = await prisma.auditResult.findFirst({
        where: { shopDomain, productId },
        orderBy: { createdAt: "desc" },
      });

      if (latestAudit) {
        gaps = JSON.parse(latestAudit.gapsJson) as UcpGap[];
      }
    } catch (dbErr) {
      logger.warn("Failed to load audit gaps from DB, using empty gaps", {
        productId,
        error: dbErr instanceof Error ? dbErr.message : String(dbErr),
      });
    }

    if (gaps.length === 0) {
      return json({
        success: true,
        suggestions: [],
        message: "No gaps found. Run an audit first to identify missing metafields.",
      });
    }

    // Generate AI suggestions
    const suggestions = await generateMetafieldSuggestions(product, gaps);

    logger.info("Autofill suggestions generated", {
      shopDomain,
      productId,
      count: suggestions.length,
    });

    return json({ success: true, suggestions });
  } catch (err) {
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(err, correlationId);
    logger.error("Autofill endpoint error", {
      shopDomain,
      productId,
      correlationId,
      error: err instanceof Error ? err.message : String(err),
    });
    return json(
      { success: false, error: userMessage, correlationId },
      { status: 500 },
    );
  }
};
