import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { MOCK_AUDIT, MOCK_SIMGYM, MOCK_PRODUCT } from "../lib/mock-data.server";
import { validateProductId, safeErrorMessage, validateJsonContentType } from "../lib/validation.server";
import { checkRateLimit } from "../lib/rate-limiter.server";
import { runAuditPipeline } from "../lib/audit-pipeline.server";
import { analyzeGtinHealth } from "../lib/gtin-validator.server";

const isMockMode = () =>
  !process.env.GEMINI_API_KEY || process.env.MOCK_MODE === "true";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  const contentTypeError = validateJsonContentType(request);
  if (contentTypeError) {
    return json({ success: false, error: contentTypeError }, { status: 415 });
  }

  const body = (await request.json()) as { productId: string };

  // Rate limit by shop domain
  const { allowed, retryAfterSeconds } = checkRateLimit(shopDomain);
  if (!allowed) {
    return json(
      { success: false, error: "Rate limit exceeded. Try again later.", retryAfterSeconds },
      { status: 429 },
    );
  }

  let productId: string;
  try {
    productId = validateProductId(body.productId);
  } catch (err) {
    return json(
      { success: false, error: err instanceof Error ? err.message : "Invalid product ID" },
      { status: 400 },
    );
  }

  if (isMockMode()) {
    const gtinReport = analyzeGtinHealth(MOCK_PRODUCT);
    return json({
      success: true,
      audit: { ...MOCK_AUDIT, shopDomain, analyzedAt: new Date().toISOString() },
      simgym: { ...MOCK_SIMGYM, shopDomain, analyzedAt: new Date().toISOString() },
      gtinReport,
    });
  }

  try {
    const { audit, simgym, gtinReport } = await runAuditPipeline(admin, shopDomain, productId);
    return json({ success: true, audit, simgym, gtinReport });
  } catch (error) {
    if (error instanceof Error && error.message === "Product not found") {
      return json(
        { success: false, error: "Product not found" },
        { status: 404 },
      );
    }
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(error, correlationId);
    return json(
      {
        success: false,
        error: userMessage,
        correlationId,
      },
      { status: 500 },
    );
  }
};
