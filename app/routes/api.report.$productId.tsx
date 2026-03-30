import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { generateAuditPDF } from "../lib/pdf-generator.server";
import { MOCK_AUDIT, MOCK_SIMGYM } from "../lib/mock-data.server";
import prisma from "../db.server";
import type { AuditResult, SimGymResult, ScoreBreakdown, UcpGap } from "../lib/types";
import { validateProductId, sanitizeForFilename, safeErrorMessage } from "../lib/validation.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shopDomain = session.shop;

  let productId: string;
  try {
    productId = validateProductId(decodeURIComponent(params.productId ?? ""));
  } catch {
    return new Response("Invalid product ID.", { status: 400 });
  }

  const isMockMode = !process.env.GEMINI_API_KEY || process.env.MOCK_MODE === "true";

  let audit: AuditResult;
  let simgym: SimGymResult | undefined;

  if (isMockMode) {
    audit = { ...MOCK_AUDIT, shopDomain };
    simgym = { ...MOCK_SIMGYM, shopDomain };
  } else {
    // Load from database
    const [dbAudit, dbSimgym] = await Promise.all([
      prisma.auditResult.findFirst({
        where: { productId, shopDomain },
        orderBy: { createdAt: "desc" },
      }),
      prisma.simGymResult.findFirst({
        where: { productId, shopDomain },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    if (!dbAudit) {
      return new Response("Audit not found. Run an audit first.", {
        status: 404,
      });
    }

    audit = {
      productId: dbAudit.productId,
      productTitle: dbAudit.productTitle,
      shopDomain: dbAudit.shopDomain,
      score: dbAudit.score,
      scoreBreakdown: JSON.parse(dbAudit.scoreBreakdownJson) as ScoreBreakdown,
      gaps: JSON.parse(dbAudit.gapsJson) as UcpGap[],
      topMutations: JSON.parse(dbAudit.topMutationsJson) as string[],
      ucpManifestFound: dbAudit.ucpManifestFound,
      llmsTxtFound: dbAudit.llmsTxtFound,
      geminiAnalysis: dbAudit.geminiAnalysis ?? undefined,
      analyzedAt: dbAudit.createdAt.toISOString(),
      isMock: false,
    };

    if (dbSimgym) {
      simgym = {
        productId: dbSimgym.productId,
        shopDomain: dbSimgym.shopDomain,
        personas: JSON.parse(dbSimgym.personasJson),
        overallReadiness: dbSimgym.overallScore,
        analyzedAt: dbSimgym.createdAt.toISOString(),
        isMock: false,
      };
    }
  }

  try {
    const pdfBuffer = await generateAuditPDF(audit, simgym);
    const safeName = sanitizeForFilename(audit.productTitle);
    const filename = `lighthouse-audit-${safeName}-${new Date().toISOString().split("T")[0]}.pdf`;

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBuffer.length),
      },
    });
  } catch (error) {
    const correlationId = crypto.randomUUID();
    const { userMessage } = safeErrorMessage(error, correlationId);
    return new Response(
      JSON.stringify({ error: userMessage, correlationId }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};
