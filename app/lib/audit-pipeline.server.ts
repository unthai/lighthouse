import { fetchProductForAudit } from "./shopify-graphql.server";
import { checkUcpInfrastructure } from "./ucp-checker.server";
import { checkAcpReadiness } from "./acp-checker.server";
import { scoreProductDeterministically } from "./ucp-scorer.server";
import { analyzeProductWithGemini } from "./gemini.server";
import { runSimGym } from "./simgym.server";
import prisma from "../db.server";
import type { AdminClient, AuditResult, SimGymResult, ScoreBreakdown, GtinReport } from "./types";
import { analyzeGtinHealth } from "./gtin-validator.server";
import { logger } from "./logger.server";

export interface AuditPipelineResult {
  audit: AuditResult;
  simgym: SimGymResult | null;
  gtinReport: GtinReport;
}

/**
 * Core audit pipeline: fetch product, check UCP infra, score, run Gemini + SimGym,
 * persist results, and return the audit + simgym data.
 *
 * Throws if the product is not found.
 */
export async function runAuditPipeline(
  admin: AdminClient,
  shopDomain: string,
  productId: string,
  options?: { deterministicOnly?: boolean; useFlash?: boolean },
): Promise<AuditPipelineResult> {
  const deterministicOnly = options?.deterministicOnly ?? false;
  const useFlash = options?.useFlash ?? false;
  // 1. Fetch product data from Shopify
  const product = await fetchProductForAudit(admin, productId);
  if (!product) {
    throw new Error("Product not found");
  }

  // 2. Check UCP infrastructure
  const infraCheck = await checkUcpInfrastructure(shopDomain);

  // 3. Deterministic scoring
  const { breakdown, deterministicGaps, deterministicScore, topMutations: deterministicMutations } =
    scoreProductDeterministically(
      product,
      infraCheck.ucpManifestFound,
      infraCheck.llmsTxtFound,
    );

  // 4. AI analysis (skip in deterministicOnly mode — faster, no API cost)
  let geminiData: Awaited<ReturnType<typeof analyzeProductWithGemini>> | null = null;
  let simgymData: Awaited<ReturnType<typeof runSimGym>> | null = null;
  let acpData: Awaited<ReturnType<typeof checkAcpReadiness>> | null = null;

  if (deterministicOnly) {
    // ACP is local (no API calls), so always run it
    try {
      acpData = await checkAcpReadiness(product, shopDomain);
    } catch (e) {
      logger.warn("ACP readiness check failed", { productId, error: String(e) });
    }
  } else {
    const [geminiResult, simgymResult, acpResult] = await Promise.allSettled([
      analyzeProductWithGemini(product, deterministicGaps, { useFlash }),
      runSimGym(product, shopDomain, { useFlash }),
      checkAcpReadiness(product, shopDomain),
    ]);

    geminiData = geminiResult.status === "fulfilled" ? geminiResult.value : null;
    simgymData = simgymResult.status === "fulfilled" ? simgymResult.value : null;
    acpData = acpResult.status === "fulfilled" ? acpResult.value : null;

    if (geminiResult.status === "rejected") {
      logger.warn("Gemini analysis failed in pipeline", {
        productId,
        error: String(geminiResult.reason),
      });
    }
    if (simgymResult.status === "rejected") {
      logger.warn("SimGym failed in pipeline", {
        productId,
        error: String(simgymResult.reason),
      });
    }
    if (acpResult.status === "rejected") {
      logger.warn("ACP readiness check failed in pipeline", {
        productId,
        error: String(acpResult.reason),
      });
    }
  }

  // 5. Combine scores
  // AI Semantics: deterministic (metafield presence) + Gemini bonus (quality analysis)
  const geminiSemanticBonus = geminiData?.semanticScore ?? 0;
  const combinedAiSemantics = Math.min(30, breakdown.aiSemantics.score + geminiSemanticBonus);
  const totalScore = Math.min(100, deterministicScore + geminiSemanticBonus);

  const allGaps = [
    ...deterministicGaps,
    ...(geminiData?.gaps ?? []),
  ].sort((a, b) => b.pointsLost - a.pointsLost);

  const geminiMutations = geminiData?.topMutations ?? [];
  const topMutations = [
    ...deterministicMutations,
    ...geminiMutations,
  ].slice(0, 8);

  const scoreBreakdown: ScoreBreakdown = {
    ...breakdown,
    aiSemantics: { score: combinedAiSemantics, max: 30 },
  };

  const audit: AuditResult = {
    productId,
    productTitle: product.title,
    shopDomain,
    score: totalScore,
    scoreBreakdown,
    gaps: allGaps,
    topMutations,
    ucpManifestFound: infraCheck.ucpManifestFound,
    llmsTxtFound: infraCheck.llmsTxtFound,
    geminiAnalysis: geminiData?.analysis,
    acpScore: acpData?.acpScore,
    acpGaps: acpData?.acpGaps,
    analyzedAt: new Date().toISOString(),
    isMock: false,
  };

  // 6. Persist to database
  await prisma.auditResult.create({
    data: {
      productId,
      productTitle: product.title,
      shopDomain,
      score: totalScore,
      scoreBreakdownJson: JSON.stringify(scoreBreakdown),
      gapsJson: JSON.stringify(allGaps),
      topMutationsJson: JSON.stringify(topMutations),
      ucpManifestFound: infraCheck.ucpManifestFound,
      llmsTxtFound: infraCheck.llmsTxtFound,
      geminiAnalysis: geminiData?.analysis,
    },
  });

  if (simgymData) {
    await prisma.simGymResult.create({
      data: {
        productId,
        shopDomain,
        personasJson: JSON.stringify(simgymData.personas),
        overallScore: simgymData.overallReadiness,
      },
    });
  }

  // 7. Compute GTIN health report
  const gtinReport = analyzeGtinHealth(product);

  return { audit, simgym: simgymData, gtinReport };
}
